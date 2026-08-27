package com.lms.controller;

import com.lms.exception.BadRequestException;
import com.lms.exception.ResourceNotFoundException;
import com.lms.model.Member;
import com.lms.repository.MemberRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/members")
public class MemberController {

    @Autowired
    private MemberRepository memberRepository;

    @GetMapping
    public List<Member> getAll() {
        return memberRepository.findAll();
    }

    @GetMapping("/{id}")
    public Member getById(@PathVariable Long id) {
        return memberRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found with id: " + id));
    }

    @PostMapping
    public ResponseEntity<Member> create(@Valid @RequestBody Member member) {
        if (memberRepository.existsByEmail(member.getEmail())) {
            throw new BadRequestException("A member with this email already exists");
        }
        if (member.getMembershipNumber() != null && memberRepository.existsByMembershipNumber(member.getMembershipNumber())) {
            throw new BadRequestException("Membership number already in use");
        }
        return ResponseEntity.ok(memberRepository.save(member));
    }

    @PutMapping("/{id}")
    public Member update(@PathVariable Long id, @Valid @RequestBody Member updated) {
        Member member = memberRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found with id: " + id));
        member.setFirstName(updated.getFirstName());
        member.setLastName(updated.getLastName());
        member.setEmail(updated.getEmail());
        member.setPhone(updated.getPhone());
        member.setAddress(updated.getAddress());
        return memberRepository.save(member);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        if (!memberRepository.existsById(id)) {
            throw new ResourceNotFoundException("Member not found with id: " + id);
        }
        memberRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Member deleted"));
    }
}
