package com.ambreEcom.core.controller;

import com.ambreEcom.core.dto.AdminDashboardDto;
import com.ambreEcom.core.service.AdminDashboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AdminDashboardController {

    @Autowired
    private AdminDashboardService adminDashboardService;

    @GetMapping("/admin/dashboard")
    public ResponseEntity<AdminDashboardDto> getAdminDashboard(){
        AdminDashboardDto adminDashboardDto = adminDashboardService.getAdminDashboard();
        return ResponseEntity.ok().body(adminDashboardDto);
    }
}
