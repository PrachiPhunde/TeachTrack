package com.example.teach_track.repository;

import com.example.teach_track.model.Assessment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface AssessmentRepository extends JpaRepository<Assessment, Long> {
    @Query("SELECT a FROM Assessment a JOIN FETCH a.subject WHERE a.user.id = :userId")
    List<Assessment> findByUserId(@Param("userId") Long userId);
    
    @Query("SELECT a FROM Assessment a JOIN FETCH a.subject WHERE a.user.id = :userId AND a.subject.id = :subjectId")
    List<Assessment> findByUserIdAndSubjectId(@Param("userId") Long userId, @Param("subjectId") Long subjectId);
}
