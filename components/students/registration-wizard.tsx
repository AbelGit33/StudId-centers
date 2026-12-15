"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  Clock,
  GraduationCap,
  LoaderCircle,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhotoStudio } from "@/components/photos/photo-studio";
import {
  academicStepSchema,
  emergencyStepSchema,
  personalStepSchema,
  photoStepSchema,
  studentRegistrationSchema,
  type StudentRegistrationInput,
} from "@/lib/student-management";

type Option = { id: string; name: string; code?: string };
type ProgramOption = Option & { durationYears: number };
type CollegeOption = Option & { departments: Array<Option & { programs: ProgramOption[] }> };
type FormState = Record<keyof StudentRegistrationInput, string>;

const initialForm: FormState = {
  firstName: "", middleName: "", lastName: "",
  firstNameAm: "", middleNameAm: "", lastNameAm: "",
  gender: "", dateOfBirth: "", nationality: "Ethiopian", phone: "", email: "",
  region: "", zone: "", woreda: "",
  collegeId: "", departmentId: "", programId: "", programLevel: "UNDERGRADUATE",
  studyYear: "1", semester: "1", admissionYear: String(new Date().getFullYear()), entryType: "REGULAR",
  emergencyName: "", emergencyPhone: "", emergencyRelation: "", bloodGroup: "",
  photoStorageKey: "",
};

const stepNames = ["Personal", "Academic", "Emergency", "Photo", "Review"];
const validators = [personalStepSchema, academicStepSchema, emergencyStepSchema, photoStepSchema];

type RegistrationWizardProps = {
  colleges: CollegeOption[];
  initial?: Partial<FormState>;
  studentId?: string;
};

export function RegistrationWizard({ colleges, initial, studentId }: RegistrationWizardProps) {
  const router = useRouter();
  const storageKey = `inu-student-registration-${studentId ?? "new"}`;
  const [values, setValues] = useState<FormState>({ ...initialForm, ...initial });
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [duplicates, setDuplicates] = useState<Array<{ studentNumber: string; firstName: string; middleName: string; lastName: string }>>([]);
  const [confirmDuplicates, setConfirmDuplicates] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedDraft, setSavedDraft] = useState(false);
  const [notice, setNotice] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [photoDraft, setPhotoDraft] = useState<Blob | null>(null);
  const [savedStudentId, setSavedStudentId] = useState<string | null>(null);
  const [consentAccepted, setConsentAccepted] = useState(false);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (saved && !studentId) {
        const parsed: unknown = JSON.parse(saved);
        if (parsed && typeof parsed === "object") setValues({ ...initialForm, ...parsed });
      }
    } catch {
      setNotice("The saved browser draft could not be restored.");
    } finally {
      setHydrated(true);
    }
  }, [storageKey, studentId]);

  useEffect(() => {
    if (!hydrated || studentId) return;
    const timer = window.setTimeout(() => {
      window.sessionStorage.setItem(storageKey, JSON.stringify(values));
      setSavedDraft(true);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [hydrated, storageKey, studentId, values]);

  const selectedCollege = useMemo(
    () => colleges.find((college) => college.id === values.collegeId),
    [colleges, values.collegeId],
  );
  const departments = selectedCollege?.departments ?? [];
  const selectedDepartment = departments.find((department) => department.id === values.departmentId);
  const programs = selectedDepartment?.programs ?? [];
  const selectedProgram = programs.find((program) => program.id === values.programId);
  const selectedDuration = selectedProgram?.durationYears ?? (values.programId ? 4 : undefined);
  const onlyProgramId = programs.length === 1 ? programs[0].id : "";
  const academicSummary = selectedDepartment
    ? `${selectedDepartment.name}${
        selectedProgram && selectedProgram.name !== selectedDepartment.name ? ` / ${selectedProgram.name}` : ""
      }${selectedDuration ? ` · ${selectedDuration}-year programme` : ""}`
    : "Not selected";
  const departmentCount = useMemo(
    () => colleges.reduce((total, college) => total + college.departments.length, 0),
    [colleges],
  );

  useEffect(() => {
    if (!values.departmentId || !onlyProgramId || values.programId === onlyProgramId) return;
    setValues((current) => ({ ...current, programId: onlyProgramId }));
  }, [onlyProgramId, values.departmentId, values.programId]);

  function updateValue(event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    const { name, value } = event.target;
    setValues((current) => {
      if (name === "collegeId") {
        return { ...current, collegeId: value, departmentId: "", programId: "" };
      }
      if (name === "departmentId") {
        const department = colleges
          .find((college) => college.id === current.collegeId)
          ?.departments.find((item) => item.id === value);
        const onlyProgram = department?.programs.length === 1 ? department.programs[0] : undefined;
        return { ...current, departmentId: value, programId: onlyProgram?.id ?? "" };
      }
      return { ...current, [name]: value };
    });
    setErrors((current) => ({
      ...current,
      [name]: "",
      ...(name === "collegeId" ? { departmentId: "", programId: "" } : {}),
      ...(name === "departmentId" ? { programId: "" } : {}),
    }));
  }

  function chooseCollege(collegeId: string) {
    setValues((current) => ({ ...current, collegeId, departmentId: "", programId: "" }));
    setErrors((current) => ({ ...current, collegeId: "", departmentId: "", programId: "" }));
  }

  function validateStep(stepIndex: number) {
    const result = validators[stepIndex]?.safeParse(values);
    if (!result) return true;
    if (result.success) {
      setErrors({});
      return true;
    }
    const fieldErrors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const field = String(issue.path[0] ?? "");
      if (!fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    setErrors(fieldErrors);
    return false;
  }

  async function submit(allowDuplicates = false) {
    setNotice("");
    if (!studentId && !consentAccepted) {
      setStep(3);
      setNotice("Consent to identity data processing is required before registration.");
      return;
    }
    const parsed = savedStudentId ? null : studentRegistrationSchema.safeParse(values);
    if (parsed && !parsed.success) {
      const firstInvalid = validators.findIndex((validator) => !validator.safeParse(values).success);
      setStep(firstInvalid >= 0 ? firstInvalid : 0);
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0] ?? "");
        if (!fieldErrors[field]) fieldErrors[field] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setSaving(true);
    try {
      let savedId = savedStudentId ?? studentId;
      if (!savedStudentId) {
        const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
        if (!csrfResponse.ok) throw new Error("Could not start a secure request. Refresh and retry.");
        const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string };
        const response = await fetch(studentId ? `/api/students/${studentId}` : "/api/students", {
          method: studentId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
          body: JSON.stringify({ student: parsed?.data, confirmDuplicates: allowDuplicates, consentAccepted }),
        });
        const result = await response.json() as {
          id?: string;
          studentNumber?: string;
          error?: string;
          duplicates?: typeof duplicates;
          issues?: Array<{ path: Array<string | number>; message: string }>;
        };
        if (response.status === 409 && result.duplicates?.length) {
          setDuplicates(result.duplicates);
          setConfirmDuplicates(true);
          setNotice("Possible duplicate records were found. Review them before continuing.");
          return;
        }
        if (!response.ok || !result.id) {
          const serverErrors: Record<string, string> = {};
          for (const issue of result.issues ?? []) serverErrors[String(issue.path[0] ?? "")] = issue.message;
          setErrors(serverErrors);
          throw new Error(result.error ?? "The student record could not be saved.");
        }
        savedId = result.id;
        if (!studentId && photoDraft) setSavedStudentId(savedId);
      }

      if (!savedId) throw new Error("Student record was saved without a profile ID.");
      if (photoDraft && !studentId) {
        const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
        if (!csrfResponse.ok) throw new Error("Student saved, but the photo request could not be secured. Continue from the student profile.");
        const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string };
        const photoForm = new FormData();
        photoForm.set("studentId", savedId);
        photoForm.set("photo", photoDraft, "student-photo.webp");
        const photoResponse = await fetch("/api/photos/upload", {
          method: "POST",
          headers: { "X-CSRF-Token": csrfToken },
          body: photoForm,
        });
        const photoResult = await photoResponse.json() as { error?: string };
        if (!photoResponse.ok) {
          setSavedStudentId(savedId);
          throw new Error(`Student saved, but the photo was not submitted: ${photoResult.error ?? "Please retry from this page."}`);
        }
      }
      window.sessionStorage.removeItem(storageKey);
      router.push(`/app/students/${savedId}`);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The student record could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  const field = (name: keyof FormState, label: string, type = "text", required = true) => (
    <label className="block" key={name}>
      <span className="form-label">{label}{required ? " *" : ""}</span>
      <input
        className="form-input mt-2"
        id={name}
        name={name}
        type={type}
        value={values[name]}
        onChange={updateValue}
        required={required}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
      />
      {errors[name] && <span className="mt-1 block text-xs text-destructive" id={`${name}-error`}>{errors[name]}</span>}
    </label>
  );

  const select = (
    name: keyof FormState,
    label: string,
    options: Array<{ value: string; label: string }>,
    placeholder: string,
    disabled = false,
    required = true,
  ) => (
    <label className="block" key={name}>
      <span className="form-label">{label}{required ? " *" : ""}</span>
      <select
        className="form-input mt-2"
        id={name}
        name={name}
        value={values[name]}
        onChange={updateValue}
        required={required}
        disabled={disabled}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {errors[name] && <span className="mt-1 block text-xs text-destructive" id={`${name}-error`}>{errors[name]}</span>}
    </label>
  );

  return (
    <div className="space-y-6">
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/10 bg-forest-950 text-white">
        <Image
          src="/campus-aerial.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 960px"
          className="object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/88 to-forest-950/25" aria-hidden="true" />
        <div className="relative z-10 flex flex-col gap-5 p-5 sm:p-7 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold-300">Enrolment studio · 2026</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              {studentId ? "Update student record" : "Register a new student"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-white/70">
              {studentId
                ? "Keep personal, academic, and emergency details accurate. Academic placement follows the official university catalogue."
                : "Create a complete student identity record, from personal details and academic placement to photo capture and verification."}
            </p>
          </div>
          <dl className="grid shrink-0 grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-sm">
              <dt className="text-[0.6rem] font-semibold uppercase tracking-wide text-white/60">Colleges</dt>
              <dd className="mt-0.5 text-lg font-semibold text-white">{colleges.length}</dd>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-sm">
              <dt className="text-[0.6rem] font-semibold uppercase tracking-wide text-white/60">Departments</dt>
              <dd className="mt-0.5 text-lg font-semibold text-white">{departmentCount}</dd>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur-sm">
              <dt className="text-[0.6rem] font-semibold uppercase tracking-wide text-white/60">Years</dt>
              <dd className="mt-0.5 text-lg font-semibold text-white">4–7</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="app-panel">
        <ol className="grid grid-cols-5 gap-2" aria-label="Registration progress">
          {stepNames.map((name, index) => (
            <li className="min-w-0" key={name}>
              <div className={`h-1.5 rounded-full ${index <= step ? "bg-primary" : "bg-muted"}`} />
              <p className={`mt-2 truncate text-[0.68rem] font-semibold ${index === step ? "text-primary" : "text-muted-foreground"}`}>
                <span className="mr-1">{index + 1}.</span>{name}
              </p>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex items-end justify-between gap-4">
          <div>
            <p className="app-eyebrow">STUDENT REGISTRATION · STEP {step + 1} OF {stepNames.length}</p>
            <h2 className="mt-2 text-xl font-semibold text-foreground">{stepNames[step]}</h2>
          </div>
          {savedDraft && !studentId && <span className="text-xs text-muted-foreground">Draft saved in this browser tab</span>}
        </div>
      </section>

      <section className="app-panel space-y-5">
        {step === 0 && (
          <div className="grid gap-5 md:grid-cols-2">
            {field("firstName", "First name")}
            {field("middleName", "Father name")}
            {field("lastName", "Grandfather name")}
            {select("gender", "Sex", [{ value: "FEMALE", label: "Female" }, { value: "MALE", label: "Male" }], "Select sex")}
            {field("firstNameAm", "First name (Amharic)")}
            {field("middleNameAm", "Father name (Amharic)")}
            {field("lastNameAm", "Grandfather name (Amharic)")}
            {field("dateOfBirth", "Date of birth", "date")}
            {field("nationality", "Nationality")}
            {field("phone", "Phone number", "tel")}
            {field("email", "Email address", "email", false)}
            {field("region", "Region")}
            {field("zone", "Zone")}
            {field("woreda", "Woreda")}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <GraduationCap className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold text-foreground">Academic placement</p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    Every student belongs to one college, department, and programme. Choose a college first; the department list and programme duration follow automatically.
                  </p>
                </div>
              </div>
            </div>

            <fieldset>
              <legend className="form-label">College *</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {colleges.map((college) => {
                  const active = college.id === values.collegeId;
                  return (
                    <button
                      key={college.id}
                      type="button"
                      onClick={() => chooseCollege(college.id)}
                      aria-pressed={active}
                      className={`group flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-primary bg-primary/5 ring-1 ring-primary"
                          : "border-border hover:border-primary/40 hover:bg-muted/40"
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg transition ${
                          active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground group-hover:text-primary"
                        }`}
                      >
                        <Building2 className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-5 text-foreground">{college.name}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {college.departments.length} {college.departments.length === 1 ? "department" : "departments"}
                        </span>
                      </span>
                      {active && <Check className="ml-auto h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              {errors.collegeId && (
                <span className="mt-1 block text-xs text-destructive" id="collegeId-error">{errors.collegeId}</span>
              )}
            </fieldset>

            <div className="grid gap-5 md:grid-cols-2">
              {select("departmentId", "Department", departments.map((item) => ({ value: item.id, label: item.name })), selectedCollege ? "Select department" : "Choose a college first", !values.collegeId)}
              {programs.length > 1 ? (
                select("programId", "Programme", programs.map((item) => ({ value: item.id, label: item.name })), selectedDepartment ? "Select programme" : "Choose a department first", !values.departmentId)
              ) : (
                <div>
                  <span className="form-label">Programme *</span>
                  <div className={`mt-2 flex min-h-11 items-center justify-between gap-3 rounded-xl border border-border px-3 py-2 ${selectedProgram ? "bg-muted/35" : "bg-muted/20"}`}>
                    <span className={`text-sm font-semibold ${selectedProgram ? "text-foreground" : "text-muted-foreground"}`}>
                      {selectedProgram?.name ?? (selectedDepartment ? "No programme available" : "Choose a department first")}
                    </span>
                    {selectedDuration && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[0.68rem] font-semibold text-primary">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {selectedDuration} years
                      </span>
                    )}
                  </div>
                  {errors.programId && <span className="mt-1 block text-xs text-destructive" id="programId-error">{errors.programId}</span>}
                </div>
              )}
            </div>

            {selectedCollege && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{selectedCollege.name}</span>
                <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className={selectedDepartment ? "text-foreground" : ""}>{selectedDepartment?.name ?? "Select a department"}</span>
                {selectedProgram && selectedProgram.name !== selectedDepartment?.name && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="text-foreground">{selectedProgram.name}</span>
                  </>
                )}
                {selectedDuration && (
                  <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {selectedDuration}-year programme
                  </span>
                )}
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-2">
              {select("programLevel", "Programme level", [
                { value: "UNDERGRADUATE", label: "Undergraduate" },
                { value: "POSTGRADUATE", label: "Postgraduate" },
                { value: "DOCTORAL", label: "Doctoral" },
              ], "Select programme level")}
              {select("studyYear", "Current year", Array.from({ length: 12 }, (_, index) => ({ value: String(index + 1), label: `Year ${index + 1}` })), "Select year")}
              {select("semester", "Semester", [{ value: "1", label: "Semester 1" }, { value: "2", label: "Semester 2" }, { value: "3", label: "Semester 3" }], "Select semester")}
              {field("admissionYear", "Admission year", "number")}
              {select("entryType", "Entry type", [
                { value: "REGULAR", label: "Regular" },
                { value: "EXTENSION", label: "Extension" },
                { value: "TRANSFER", label: "Transfer" },
                { value: "DISTANCE", label: "Distance" },
              ], "Select entry type")}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-5 md:grid-cols-2">
            {field("emergencyName", "Emergency contact name")}
            {field("emergencyPhone", "Emergency contact phone", "tel")}
            {field("emergencyRelation", "Relationship")}
            {select("bloodGroup", "Blood group", [
              { value: "A+", label: "A+" }, { value: "A-", label: "A-" },
              { value: "B+", label: "B+" }, { value: "B-", label: "B-" },
              { value: "AB+", label: "AB+" }, { value: "AB-", label: "AB-" },
              { value: "O+", label: "O+" }, { value: "O-", label: "O-" },
            ], "Not provided", false, false)}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <PhotoStudio studentId={studentId} onPhotoReady={setPhotoDraft} />
            <label className="flex items-start gap-3 rounded-xl border border-border p-4">
              <input className="mt-1 h-4 w-4 accent-primary" type="checkbox" checked={consentAccepted} onChange={(event) => setConsentAccepted(event.target.checked)} required={!studentId} />
              <span className="text-sm leading-6 text-muted-foreground">I consent to INU storing this identity and photo for university ID issuance, verification, and replacement, subject to the retention policy. Personal data is not included in QR tokens.</span>
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">
              Review the information. Student ID is generated when the record is submitted.
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Name", `${values.firstName} ${values.middleName} ${values.lastName}`],
                ["Amharic", `${values.firstNameAm} ${values.middleNameAm} ${values.lastNameAm}`],
                ["Sex / date of birth", `${values.gender} · ${values.dateOfBirth}`],
                ["Phone / email", `${values.phone} · ${values.email || "No email"}`],
                ["Location", `${values.region} / ${values.zone} / ${values.woreda}`],
                ["College", selectedCollege?.name ?? "Not selected"],
                ["Department / programme", academicSummary],
                ["Study", `${values.programLevel}, year ${values.studyYear}, semester ${values.semester}`],
                ["Admission", `${values.admissionYear} · ${values.entryType}`],
                ["Emergency contact", `${values.emergencyName} · ${values.emergencyPhone} (${values.emergencyRelation})`],
                ["Blood group", values.bloodGroup || "Not provided"],
              ].map(([label, value]) => (
                <div className="rounded-xl border border-border p-3" key={label}>
                  <p className="text-xs font-medium text-muted-foreground">{label}</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {duplicates.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4" role="alert">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <div>
                <p className="font-semibold text-foreground">Possible duplicate student</p>
                <p className="mt-1 text-sm text-muted-foreground">A matching name, date of birth, and phone number already exists:</p>
                <ul className="mt-2 space-y-1 text-sm text-foreground">
                  {duplicates.map((duplicate) => <li key={duplicate.studentNumber}>{duplicate.studentNumber} · {duplicate.firstName} {duplicate.middleName} {duplicate.lastName}</li>)}
                </ul>
                <p className="mt-2 text-xs text-muted-foreground">Submit again only if this is a different student.</p>
              </div>
            </div>
          </div>
        )}
        {notice && <p className="form-error" role="alert">{notice}</p>}
        {savedStudentId && <Link className="text-sm font-semibold text-primary hover:underline" href={`/app/students/${savedStudentId}`}>Open the saved student profile</Link>}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setStep((current) => Math.max(0, current - 1))} disabled={step === 0 || saving}>
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />Back
            </Button>
            <Link className="inline-flex h-11 items-center rounded-xl px-4 text-sm font-semibold text-muted-foreground hover:bg-muted" href="/app/students">Cancel</Link>
          </div>
          {step < 4 ? (
            <Button type="button" onClick={() => validateStep(step) && setStep((current) => Math.min(4, current + 1))}>
              Continue<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          ) : (
            <Button type="button" disabled={saving} onClick={() => void submit(confirmDuplicates)}>
              {saving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="mr-2 h-4 w-4" aria-hidden="true" />}
              {saving ? "Saving..." : studentId ? "Save changes" : savedStudentId ? "Retry photo submission" : confirmDuplicates ? "Submit anyway" : "Register student"}
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
