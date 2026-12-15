export class StudentOwnershipError extends Error {
  constructor() {
    super("You can only access your own student data.");
    this.name = "StudentOwnershipError";
  }
}

export function assertOwnStudentData(userId: string | null | undefined, studentUserId: string | null | undefined) {
  if (!userId || !studentUserId || userId !== studentUserId) throw new StudentOwnershipError();
  return true;
}
