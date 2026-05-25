package com.example.teach_track.controller;

import com.example.teach_track.model.ActivityLog;
import com.example.teach_track.model.Subject;
import com.example.teach_track.model.Topic;
import com.example.teach_track.model.User;
import com.example.teach_track.repository.ActivityLogRepository;
import com.example.teach_track.repository.SubjectRepository;
import com.example.teach_track.repository.TopicRepository;
import com.example.teach_track.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/topics")
@CrossOrigin(origins = "*")
public class TopicController {

    private final TopicRepository topicRepo;
    private final SubjectRepository subjectRepo;
    private final UserRepository userRepo;
    private final ActivityLogRepository logRepo;

    public TopicController(TopicRepository topicRepo,
                           SubjectRepository subjectRepo,
                           UserRepository userRepo,
                           ActivityLogRepository logRepo) {
        this.topicRepo = topicRepo;
        this.subjectRepo = subjectRepo;
        this.userRepo = userRepo;
        this.logRepo = logRepo;
    }

    @GetMapping
    public ResponseEntity<?> all(@RequestParam Long userId) {
        return ResponseEntity.ok(topicRepo.findByUserId(userId));
    }

    @GetMapping("/subject/{subjectId}")
    public ResponseEntity<?> topicsForSubject(@PathVariable Long subjectId,
                                              @RequestParam Long userId) {
        List<Topic> list = topicRepo.findByUserIdAndSubjectId(userId, subjectId);
        return ResponseEntity.ok(list);
    }

    @GetMapping("/filter")
    public ResponseEntity<?> filter(@RequestParam Long userId,
                                    @RequestParam(required = false) Long subjectId,
                                    @RequestParam(required = false) Integer unitNumber,
                                    @RequestParam(required = false) Boolean completed) {

        List<Topic> base = topicRepo.findByUserId(userId);

        List<Topic> filtered = base.stream()
                .filter(t -> subjectId == null || t.getSubject().getId().equals(subjectId))
                .filter(t -> unitNumber == null || unitNumber.equals(t.getUnitNumber()))
                .filter(t -> completed == null || t.isCompleted() == completed)
                .collect(Collectors.toList());

        return ResponseEntity.ok(filtered);
    }

    @PostMapping("/subject/{subjectId}")
    public ResponseEntity<?> create(@PathVariable Long subjectId,
                                    @RequestParam Long userId,
                                    @RequestBody Topic payload) {
        Optional<User> uOpt = userRepo.findById(userId);
        if (uOpt.isEmpty()) return ResponseEntity.badRequest().body("User not found");

        Optional<Subject> sOpt = subjectRepo.findById(subjectId);
        if (sOpt.isEmpty() || !sOpt.get().getUser().getId().equals(userId)) {
            return ResponseEntity.badRequest().body("Subject not found for this user");
        }

        Topic t = new Topic();
        t.setName(payload.getName());
        t.setUnitNumber(payload.getUnitNumber());
        t.setEstimatedHours(payload.getEstimatedHours() == null ? 1 : payload.getEstimatedHours());
        t.setSubject(sOpt.get());
        t.setUser(uOpt.get());
        t.setCreatedAt(Instant.now());

        Topic saved = topicRepo.save(t);

        logRepo.save(new ActivityLog(
                "Added topic \"" + t.getName() + "\" to "
                        + sOpt.get().getName() + " - Unit " + t.getUnitNumber(),
                uOpt.get()
        ));

        return ResponseEntity.ok(saved);
    }

    @PostMapping("/complete/{topicId}")
    public ResponseEntity<?> complete(@PathVariable Long topicId, @RequestParam Long userId) {
        Optional<Topic> tOpt = topicRepo.findById(topicId);
        if (tOpt.isEmpty() || !tOpt.get().getUser().getId().equals(userId)) {
            return ResponseEntity.notFound().build();
        }
        Topic t = tOpt.get();
        t.setCompleted(true);
        t.setCompletedAt(Instant.now());
        topicRepo.save(t);

        logRepo.save(new ActivityLog("Completed topic: " + t.getName(), t.getUser()));
        return ResponseEntity.ok(t);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, @RequestParam Long userId) {
        Optional<Topic> tOpt = topicRepo.findById(id);
        if (tOpt.isEmpty() || !tOpt.get().getUser().getId().equals(userId)) {
            return ResponseEntity.notFound().build();
        }
        Topic t = tOpt.get();
        topicRepo.delete(t);
        logRepo.save(new ActivityLog("Deleted topic: " + t.getName(), t.getUser()));
        return ResponseEntity.ok().build();
    }
}
