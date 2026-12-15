CREATE INDEX "Student_studyYear_deletedAt_idx" ON "Student"("studyYear", "deletedAt");
CREATE INDEX "Student_admissionYear_deletedAt_idx" ON "Student"("admissionYear", "deletedAt");
CREATE INDEX "Student_dateOfBirth_phone_deletedAt_idx" ON "Student"("dateOfBirth", "phone", "deletedAt");
