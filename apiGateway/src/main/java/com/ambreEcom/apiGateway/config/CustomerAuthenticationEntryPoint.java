package com.ambreEcom.apiGateway.config;

import com.ambreEcom.apiGateway.dto.ErrorResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.LocalDateTime;

@Component
public class CustomerAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    public CustomerAuthenticationEntryPoint(ObjectMapper objectMapper){
        this.objectMapper = objectMapper;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException authException) throws IOException {

        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        String code;
        String message;

        if(header==null || !header.startsWith("Bearer")){
            code = "TOKEN_MISSING";
            message = "Authentication token is missing";
        } else if (isExpired(authException)){
            code="TOKEN_EXPIRED";
            message="Access token has expired";
        } else {
            code="TOKEN_INVALID";
            message="Access token is invalid";
        }

        ErrorResponse body = new ErrorResponse(
                LocalDateTime.now(),
                HttpStatus.UNAUTHORIZED.value(),
                code,
                message,
                request.getRequestURI());

        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        objectMapper.writeValue(response.getOutputStream(),body);
    }

    private boolean isExpired(Throwable ex) {
        while (ex != null) {
            String msg = ex.getMessage();
            if (msg != null && msg.toLowerCase().contains("expired")) {
                return true;
            }
            ex = ex.getCause();
        }
        return false;
    }
}
