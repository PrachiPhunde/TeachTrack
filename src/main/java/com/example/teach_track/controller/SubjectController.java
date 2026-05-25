package com.example.teach_track.controller;

import com.example.teach_track.model.ActivityLog;
import com.example.teach_track.model.Subject;
import com.example.teach_track.model.User;
import com.example.teach_track.model.Topic;
import com.example.teach_track.repository.ActivityLogRepository;
import com.example.teach_track.repository.SubjectRepository;
import com.example.teach_track.repository.TopicRepository;
import com.example.teach_track.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/subjects")
@CrossOrigin(origins = "*")
public class SubjectController {

    private final SubjectRepository subjectRepo;
    private final TopicRepository topicRepo;
    private final UserRepository userRepo;
    private final ActivityLogRepository logRepo;

    public SubjectController(SubjectRepository subjectRepo,
                             TopicRepository topicRepo,
                             UserRepository userRepo,
                             ActivityLogRepository logRepo) {
        this.subjectRepo = subjectRepo;
        this.topicRepo = topicRepo;
        this.userRepo = userRepo;
        this.logRepo = logRepo;
    }

    @GetMapping
    public ResponseEntity<?> all(@RequestParam Long userId) {
        return ResponseEntity.ok(subjectRepo.findByUserId(userId));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestParam Long userId, @RequestBody Subject payload) {
        if (payload.getName() == null || payload.getClassName() == null || payload.getType() == null) {
            return ResponseEntity.badRequest().body("Name, class and type required");
        }

        Optional<User> uOpt = userRepo.findById(userId);
        if (uOpt.isEmpty()) return ResponseEntity.badRequest().body("User not found");
        User u = uOpt.get();

        if (payload.getTotalUnits() == null || payload.getTotalUnits() < 1) {
            payload.setTotalUnits(1);
        }

        payload.setUser(u);
        Subject saved = subjectRepo.save(payload);

        logRepo.save(new ActivityLog(
                "Added " + payload.getType() + " subject: " + payload.getName()
                        + " (" + payload.getClassName() + ")", u
        ));

        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, @RequestParam Long userId) {
        Optional<Subject> sOpt = subjectRepo.findById(id);
        if (sOpt.isEmpty() || !sOpt.get().getUser().getId().equals(userId)) {
            return ResponseEntity.notFound().build();
        }
        Subject s = sOpt.get();
        subjectRepo.delete(s);
        logRepo.save(new ActivityLog("Deleted subject: " + s.getName(), s.getUser()));
        return ResponseEntity.ok().build();
    }

    // Progress per subject for dashboard summary
    @GetMapping("/progress")
    public ResponseEntity<?> progress(@RequestParam Long userId) {
        List<Subject> subjects = subjectRepo.findByUserId(userId);
        List<Topic> allTopics = topicRepo.findByUserId(userId);

        List<Map<String, Object>> result = subjects.stream().map(s -> {
            List<Topic> subjectTopics = allTopics.stream()
                    .filter(t -> t.getSubject().getId().equals(s.getId()))
                    .collect(Collectors.toList());

            long total = subjectTopics.size();
            long completed = subjectTopics.stream().filter(Topic::isCompleted).count();

            double percent = total == 0 ? 0.0 : (completed * 100.0 / total);

            Map<String, Object> m = new HashMap<>();
            m.put("subjectId", s.getId());
            m.put("name", s.getName());
            m.put("className", s.getClassName());
            m.put("type", s.getType());
            m.put("totalTopics", total);
            m.put("completedTopics", completed);
            m.put("completionPercent", percent);
            return m;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(result);
    }
}
