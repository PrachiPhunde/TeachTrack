package com.example.teach_track.controller;

import com.example.teach_track.model.User;
import com.example.teach_track.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    private final UserRepository userRepo;

    public AuthController(UserRepository userRepo) {
        this.userRepo = userRepo;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> payload) {
        String name = payload.get("name");
        String email = payload.get("email");
        String password = payload.get("password");

        if (name == null || email == null || password == null) {
            return ResponseEntity.badRequest().body("Name, email and password are required.");
        }

        if (userRepo.findByEmail(email).isPresent()) {
            return ResponseEntity.badRequest().body("Email already registered.");
        }

        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPassword(password);
        u.setRole("TEACHER");
        u.setLastLoginAt(Instant.now());
        User saved = userRepo.save(u);

        saved.setPassword(null);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> payload) {
        String email = payload.get("email");
        String password = payload.get("password");

        Optional<User> uOpt = userRepo.findByEmail(email);
        if (uOpt.isEmpty() || !uOpt.get().getPassword().equals(password)) {
            return ResponseEntity.status(401).body("Invalid credentials");
        }

        User u = uOpt.get();
        u.setLastLoginAt(Instant.now());
        userRepo.save(u);
        u.setPassword(null);
        return ResponseEntity.ok(u);
    }

    @GetMapping("/me/{id}")
    public ResponseEntity<?> me(@PathVariable Long id) {
        Optional<User> uOpt = userRepo.findById(id);
        if (uOpt.isEmpty()) return ResponseEntity.notFound().build();
        User u = uOpt.get();
        u.setPassword(null);
        return ResponseEntity.ok(u);
    }
}
