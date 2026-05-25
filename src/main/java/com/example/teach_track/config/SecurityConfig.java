package com.example.teach_track.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {

        http
            .csrf(csrf -> csrf.disable())
            .cors(Customizer.withDefaults())
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(
                        "/", "/index.html", "/login.html", "/register.html",
                        "/js/**", "/css/**", "/images/**",
                        "/api/auth/**"
                ).permitAll()
                .requestMatchers("/api/**").permitAll()   // <<== MAKE ALL YOUR API PUBLIC
                .anyRequest().permitAll()
            )
            .httpBasic(httpBasic -> httpBasic.disable())   // disable default login pop-up
            .formLogin(form -> form.disable());            // no form login

        return http.build();
    }
}
