package com.example.teach_track.controller;

import com.example.teach_track.model.ActivityLog;
import com.example.teach_track.model.Assessment;
import com.example.teach_track.model.Subject;
import com.example.teach_track.model.Topic;
import com.example.teach_track.repository.*;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/reports")
@CrossOrigin(origins = "*")
public class ReportController {

    private final SubjectRepository subjectRepo;
    private final TopicRepository topicRepo;
    private final AssessmentRepository assessmentRepo;
    private final ActivityLogRepository logRepo;

    public ReportController(SubjectRepository subjectRepo,
                            TopicRepository topicRepo,
                            AssessmentRepository assessmentRepo,
                            ActivityLogRepository logRepo) {
        this.subjectRepo = subjectRepo;
        this.topicRepo = topicRepo;
        this.assessmentRepo = assessmentRepo;
        this.logRepo = logRepo;
    }

    // overall summary – for dashboard cards + export
    @GetMapping("/summary")
    public ResponseEntity<?> summary(@RequestParam Long userId) {
        List<Subject> subjects = subjectRepo.findByUserId(userId);
        List<Topic> topics = topicRepo.findByUserId(userId);
        List<Assessment> assessments = assessmentRepo.findByUserId(userId);

        long totalSubjects = subjects.size();
        long totalTopics = topics.size();
        long completedTopics = topics.stream().filter(Topic::isCompleted).count();
        long totalAssessments = assessments.size();

        Map<String, Object> res = new HashMap<>();
        res.put("totalSubjects", totalSubjects);
        res.put("totalTopics", totalTopics);
        res.put("completedTopics", completedTopics);
        res.put("totalAssessments", totalAssessments);

        double progress = totalTopics == 0 ? 0.0 : (completedTopics * 100.0 / totalTopics);
        res.put("overallCompletionPercent", progress);

        return ResponseEntity.ok(res);
    }

    @GetMapping("/logs")
    public ResponseEntity<?> logs(@RequestParam Long userId) {
        List<ActivityLog> logs = logRepo.findByUserIdOrderByCreatedAtDesc(userId);
        // limit to latest 100
        if (logs.size() > 100) {
            logs = logs.subList(0, 100);
        }
        return ResponseEntity.ok(logs);
    }

    @GetMapping("/activity")
    public ResponseEntity<?> activity(@RequestParam Long userId) {
        return ResponseEntity.ok(logRepo.findByUserIdOrderByCreatedAtDesc(userId));
    }

    // per-subject detailed list for export
    @GetMapping("/subject-progress")
    public ResponseEntity<?> subjectProgress(@RequestParam Long userId) {
        List<Subject> subjects = subjectRepo.findByUserId(userId);
        List<Topic> allTopics = topicRepo.findBySubjectUserId(userId);

        List<Map<String, Object>> result = subjects.stream().map(s -> {
            List<Topic> subTopics = allTopics.stream()
                    .filter(t -> t.getSubject().getId().equals(s.getId()))
                    .collect(Collectors.toList());
            long total = subTopics.size();
            long completed = subTopics.stream().filter(Topic::isCompleted).count();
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

    @GetMapping(value = "/export/teaching", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> exportTeachingReport(@RequestParam Long userId,
                                                       @RequestParam(required = false) Long subjectId) {
        List<Subject> subjects;
        List<Topic> topics;

        if (subjectId != null) {
            Optional<Subject> subjectOpt = subjectRepo.findById(subjectId);
            if (subjectOpt.isEmpty() || !subjectOpt.get().getUser().getId().equals(userId)) {
                return ResponseEntity.badRequest().body("Subject not found for this user.");
            }
            subjects = List.of(subjectOpt.get());
            topics = topicRepo.findByUserIdAndSubjectId(userId, subjectId);
        } else {
            subjects = subjectRepo.findByUserId(userId);
            topics = topicRepo.findByUserId(userId);
        }

        Map<Long, List<Topic>> topicsBySubject = topics.stream()
                .collect(Collectors.groupingBy(t -> t.getSubject().getId()));

        StringBuilder sb = new StringBuilder();
        sb.append("TeachTrack – Teaching Progress Report\n");
        sb.append("Total Subjects: ").append(subjects.size()).append("\n");
        sb.append("Generated On: ").append(DateTimeFormatter.ISO_LOCAL_DATE.format(java.time.LocalDate.now())).append("\n\n");

        if (subjects.isEmpty()) {
            sb.append("No subjects available for export.\n");
            return ResponseEntity.ok(sb.toString());
        }

        for (Subject subject : subjects) {
            List<Topic> subjectTopics = topicsBySubject.getOrDefault(subject.getId(), Collections.emptyList());
            long completed = subjectTopics.stream().filter(Topic::isCompleted).count();
            long total = subjectTopics.size();
            double percent = total == 0 ? 0.0 : (completed * 100.0 / total);

            sb.append("Subject: ").append(subject.getName())
                    .append(" | Class: ").append(subject.getClassName())
                    .append(" | Type: ").append(subject.getType())
                    .append("\n")
                    .append("Topics: ").append(completed).append("/").append(total)
                    .append(" (").append(String.format(Locale.US, "%.1f", percent)).append("%)\n");

            if (subjectTopics.isEmpty()) {
                sb.append("  • No topics recorded yet.\n\n");
                continue;
            }

            subjectTopics.stream()
                    .sorted(Comparator.comparing(Topic::getUnitNumber, Comparator.nullsLast(Integer::compareTo)))
                    .forEach(topic -> sb.append("  • Unit ")
                            .append(topic.getUnitNumber() == null ? "-" : topic.getUnitNumber())
                            .append(": ").append(topic.getName())
                            .append(" | Hours: ").append(topic.getEstimatedHours() == null ? "-" : topic.getEstimatedHours())
                            .append(topic.isCompleted()
                                    ? " | Status: Completed" + (topic.getCompletedAt() != null
                                        ? " on " + DateTimeFormatter.ISO_INSTANT.format(topic.getCompletedAt())
                                        : "")
                                    : " | Status: Pending")
                            .append("\n"));
            sb.append("\n");
        }

        return ResponseEntity.ok(sb.toString());
    }

    @GetMapping(value = "/export/assessments", produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> exportAssessmentReport(@RequestParam Long userId,
                                                         @RequestParam(required = false) Long subjectId,
                                                         @RequestParam(required = false) String from,
                                                         @RequestParam(required = false) String to) {
        List<Assessment> assessments;

        if (subjectId != null) {
            Optional<Subject> subjectOpt = subjectRepo.findById(subjectId);
            if (subjectOpt.isEmpty() || !subjectOpt.get().getUser().getId().equals(userId)) {
                return ResponseEntity.badRequest().body("Subject not found for this user.");
            }
            assessments = assessmentRepo.findByUserIdAndSubjectId(userId, subjectId);
        } else {
            assessments = assessmentRepo.findByUserId(userId);
        }

        LocalDate fromDate = (from != null && !from.isBlank()) ? LocalDate.parse(from) : null;
        LocalDate toDate = (to != null && !to.isBlank()) ? LocalDate.parse(to) : null;

        if (fromDate != null || toDate != null) {
            assessments = assessments.stream()
                    .filter(a -> {
                        if (a.getDate() == null) {
                            return false;
                        }
                        if (fromDate != null && a.getDate().isBefore(fromDate)) {
                            return false;
                        }
                        if (toDate != null && a.getDate().isAfter(toDate)) {
                            return false;
                        }
                        return true;
                    })
                    .collect(Collectors.toList());
        }

        StringBuilder sb = new StringBuilder();
        sb.append("TeachTrack – Assessment Report\n");
        sb.append("Total Assessments: ").append(assessments.size()).append("\n");
        sb.append("Generated On: ").append(DateTimeFormatter.ISO_LOCAL_DATE.format(java.time.LocalDate.now())).append("\n\n");

        if (assessments.isEmpty()) {
            sb.append("No assessments available for export.\n");
            return ResponseEntity.ok(sb.toString());
        }

        assessments.stream()
                .sorted(Comparator.comparing(Assessment::getDate, Comparator.nullsLast(Comparator.naturalOrder())))
                .forEach(assessment -> sb.append("Subject: ")
                        .append(assessment.getSubject() != null ? assessment.getSubject().getName() : "Unknown")
                        .append(" | Type: ").append(assessment.getType())
                        .append("\n")
                        .append("Date: ").append(assessment.getDate() != null ? assessment.getDate() : "N/A")
                        .append(" | Total Marks: ").append(
                                assessment.getTotalMarks() != null ? assessment.getTotalMarks() : "-")
                        .append("\n")
                        .append("Topics Covered: ").append(
                                assessment.getTopicsCovered() != null && !assessment.getTopicsCovered().isBlank()
                                        ? assessment.getTopicsCovered()
                                        : "Not specified")
                        .append("\n\n"));

        return ResponseEntity.ok(sb.toString());
    }
}
