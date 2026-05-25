package com.example.teach_track.repository;

import com.example.teach_track.model.Topic;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TopicRepository extends JpaRepository<Topic, Long> {
    @Query("SELECT t FROM Topic t JOIN FETCH t.subject WHERE t.user.id = :userId")
    List<Topic> findByUserId(@Param("userId") Long userId);
    
    @Query("SELECT t FROM Topic t JOIN FETCH t.subject WHERE t.user.id = :userId AND t.subject.id = :subjectId")
    List<Topic> findByUserIdAndSubjectId(@Param("userId") Long userId, @Param("subjectId") Long subjectId);
    
    @Query("SELECT t FROM Topic t JOIN FETCH t.subject WHERE t.subject.user.id = :userId")
    List<Topic> findBySubjectUserId(@Param("userId") Long userId);
}
