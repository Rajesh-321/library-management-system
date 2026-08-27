package com.lms.repository;

import com.lms.model.BorrowRecord;
import com.lms.model.BorrowStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BorrowRecordRepository extends JpaRepository<BorrowRecord, Long> {
    List<BorrowRecord> findByMemberId(Long memberId);
    List<BorrowRecord> findByBookId(Long bookId);
    List<BorrowRecord> findByStatus(BorrowStatus status);
    long countByBookIdAndStatus(Long bookId, BorrowStatus status);
}
