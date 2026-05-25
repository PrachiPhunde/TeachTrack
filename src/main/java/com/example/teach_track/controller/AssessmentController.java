package com.example.teach_track.controller;

import com.example.teach_track.model.ActivityLog;
import com.example.teach_track.model.Assessment;
import com.example.teach_track.model.Subject;
import com.example.teach_track.model.User;
import com.example.teach_track.repository.ActivityLogRepository;
import com.example.teach_track.repository.AssessmentRepository;
import com.example.teach_track.repository.SubjectRepository;
import com.example.teach_track.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/assessments")
@CrossOrigin(origins = "*")
public class AssessmentController {

    private final AssessmentRepository assessmentRepo;
    private final SubjectRepository subjectRepo;
    private final UserRepository userRepo;
    private final ActivityLogRepository logRepo;

    public AssessmentController(AssessmentRepository assessmentRepo,
                                SubjectRepository subjectRepo,
                                UserRepository userRepo,
                                ActivityLogRepository logRepo) {
        this.assessmentRepo = assessmentRepo;
        this.subjectRepo = subjectRepo;
        this.userRepo = userRepo;
        this.logRepo = logRepo;
    }

    @GetMapping
    public ResponseEntity<?> all(@RequestParam Long userId) {
        return ResponseEntity.ok(assessmentRepo.findByUserId(userId));
    }

    @GetMapping("/subject/{subjectId}")
    public ResponseEntity<?> bySubject(@PathVariable Long subjectId,
                                       @RequestParam Long userId) {
        return ResponseEntity.ok(assessmentRepo.findByUserIdAndSubjectId(userId, subjectId));
    }

    @GetMapping("/filter")
    public ResponseEntity<?> filter(@RequestParam Long userId,
                                    @RequestParam(required = false) Long subjectId,
                                    @RequestParam(required = false) String type,
                                    @RequestParam(required = false) String from,
                                    @RequestParam(required = false) String to) {
        List<Assessment> base = assessmentRepo.findByUserId(userId);

        LocalDate fromDate = (from != null && !from.isBlank()) ? LocalDate.parse(from) : null;
        LocalDate toDate = (to != null && !to.isBlank()) ? LocalDate.parse(to) : null;

        List<Assessment> filtered = base.stream()
                .filter(a -> subjectId == null || (a.getSubject() != null && a.getSubject().getId().equals(subjectId)))
                .filter(a -> type == null || type.isBlank() || type.equalsIgnoreCase(a.getType()))
                .filter(a -> {
                    if (fromDate == null && toDate == null) return true;
                    if (a.getDate() == null) return false;
                    if (fromDate != null && a.getDate().isBefore(fromDate)) return false;
                    if (toDate != null && a.getDate().isAfter(toDate)) return false;
                    return true;
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(filtered);
    }

    @PostMapping("/subject/{subjectId}")
    public ResponseEntity<?> create(@PathVariable Long subjectId,
                                    @RequestParam Long userId,
                                    @RequestBody Assessment payload) {
        Optional<User> uOpt = userRepo.findById(userId);
        if (uOpt.isEmpty()) return ResponseEntity.badRequest().body("User not found");

        Optional<Subject> sOpt = subjectRepo.findById(subjectId);
        if (sOpt.isEmpty() || !sOpt.get().getUser().getId().equals(userId)) {
            return ResponseEntity.badRequest().body("Subject not found for this user");
        }

        Assessment a = new Assessment();
        a.setType(payload.getType());
        a.setTotalMarks(payload.getTotalMarks());
        a.setTopicsCovered(payload.getTopicsCovered());
        a.setDate(payload.getDate());
        a.setSubject(sOpt.get());
        a.setUser(uOpt.get());

        Assessment saved = assessmentRepo.save(a);

        logRepo.save(new ActivityLog(
                "Added " + a.getType() + " assessment for " + sOpt.get().getName()
                        + " (" + a.getTotalMarks() + " marks)",
                uOpt.get()
        ));

        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, @RequestParam Long userId) {
        Optional<Assessment> aOpt = assessmentRepo.findById(id);
        if (aOpt.isEmpty() || !aOpt.get().getUser().getId().equals(userId)) {
            return ResponseEntity.notFound().build();
        }
        Assessment a = aOpt.get();
        assessmentRepo.delete(a);
        logRepo.save(new ActivityLog("Deleted assessment id: " + id, a.getUser()));
        return ResponseEntity.ok().build();
    }
}
