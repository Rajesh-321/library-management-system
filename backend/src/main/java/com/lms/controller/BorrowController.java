package com.lms.controller;

import com.lms.exception.BadRequestException;
import com.lms.exception.ResourceNotFoundException;
import com.lms.model.*;
import com.lms.repository.BookRepository;
import com.lms.repository.BorrowRecordRepository;
import com.lms.repository.MemberRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/borrow")
public class BorrowController {

    private static final int LOAN_PERIOD_DAYS = 14;
    private static final double FINE_PER_DAY = 5.0; // flat fine per day overdue

    @Autowired
    private BorrowRecordRepository borrowRecordRepository;

    @Autowired
    private BookRepository bookRepository;

    @Autowired
    private MemberRepository memberRepository;

    @GetMapping
    public List<BorrowRecord> getAll() {
        return borrowRecordRepository.findAll();
    }

    @GetMapping("/member/{memberId}")
    public List<BorrowRecord> getByMember(@PathVariable Long memberId) {
        return borrowRecordRepository.findByMemberId(memberId);
    }

    @GetMapping("/book/{bookId}")
    public List<BorrowRecord> getByBook(@PathVariable Long bookId) {
        return borrowRecordRepository.findByBookId(bookId);
    }

    @GetMapping("/overdue")
    public List<BorrowRecord> getOverdue() {
        return borrowRecordRepository.findByStatus(BorrowStatus.BORROWED).stream()
                .filter(r -> r.getDueDate() != null && r.getDueDate().isBefore(LocalDate.now()))
                .toList();
    }

    public record IssueRequest(Long bookId, Long memberId) {}

    @PostMapping("/issue")
    public ResponseEntity<BorrowRecord> issue(@RequestBody IssueRequest request) {
        Book book = bookRepository.findById(request.bookId())
                .orElseThrow(() -> new ResourceNotFoundException("Book not found"));
        Member member = memberRepository.findById(request.memberId())
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));

        if (book.getAvailableCopies() == null || book.getAvailableCopies() <= 0) {
            throw new BadRequestException("No available copies of this book");
        }

        BorrowRecord record = new BorrowRecord();
        record.setBook(book);
        record.setMember(member);
        record.setBorrowDate(LocalDate.now());
        record.setDueDate(LocalDate.now().plusDays(LOAN_PERIOD_DAYS));
        record.setStatus(BorrowStatus.BORROWED);

        book.setAvailableCopies(book.getAvailableCopies() - 1);
        bookRepository.save(book);

        return ResponseEntity.ok(borrowRecordRepository.save(record));
    }

    @PutMapping("/{id}/return")
    public BorrowRecord returnBook(@PathVariable Long id) {
        BorrowRecord record = borrowRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Borrow record not found"));

        if (record.getStatus() == BorrowStatus.RETURNED) {
            throw new BadRequestException("This book has already been returned");
        }

        record.setReturnDate(LocalDate.now());
        record.setStatus(BorrowStatus.RETURNED);

        if (record.getDueDate() != null && LocalDate.now().isAfter(record.getDueDate())) {
            long daysLate = ChronoUnit.DAYS.between(record.getDueDate(), LocalDate.now());
            record.setFineAmount(daysLate * FINE_PER_DAY);
        }

        Book book = record.getBook();
        book.setAvailableCopies(book.getAvailableCopies() + 1);
        bookRepository.save(book);

        return borrowRecordRepository.save(record);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> delete(@PathVariable Long id) {
        BorrowRecord record = borrowRecordRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Borrow record not found"));

        // if a still-active loan is being removed, restore the book's available count
        if (record.getStatus() == BorrowStatus.BORROWED) {
            Book book = record.getBook();
            book.setAvailableCopies(book.getAvailableCopies() + 1);
            bookRepository.save(book);
        }

        borrowRecordRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Borrow record removed"));
    }
}
