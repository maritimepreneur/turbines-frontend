import axiosInstance from "@/lib/axios";

export type GoogleFormAnswer = {
  question: string;
  value: string;
};

export type GoogleFormApplicant = {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  program: string;
  submittedAt: string;
  formTitle: string;
  formUrl: string;
  answers: GoogleFormAnswer[];
};

export type GoogleFormResponseData = {
  form: {
    title: string;
    url: string;
  };
  totalResponses: number;
  applicants: GoogleFormApplicant[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isGoogleFormAnswer(value: unknown): value is GoogleFormAnswer {
  return (
    isRecord(value) &&
    typeof value.question === "string" &&
    typeof value.value === "string"
  );
}

function isGoogleFormApplicant(value: unknown): value is GoogleFormApplicant {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.email === "string" &&
    typeof value.whatsapp === "string" &&
    typeof value.program === "string" &&
    typeof value.submittedAt === "string" &&
    typeof value.formTitle === "string" &&
    typeof value.formUrl === "string" &&
    Array.isArray(value.answers) &&
    value.answers.every(isGoogleFormAnswer)
  );
}

function isGoogleFormResponseData(value: unknown): value is GoogleFormResponseData {
  return (
    isRecord(value) &&
    isRecord(value.form) &&
    typeof value.form.title === "string" &&
    typeof value.form.url === "string" &&
    typeof value.totalResponses === "number" &&
    Array.isArray(value.applicants) &&
    value.applicants.every(isGoogleFormApplicant)
  );
}

export async function getGoogleFormResponses(): Promise<GoogleFormResponseData> {
  const response = await axiosInstance.get<unknown>("/api/gform/google-responses");
  const payload = response.data;
  if (!isRecord(payload) || !isGoogleFormResponseData(payload.data)) {
    throw new Error("Respons Google Forms tidak sesuai format.");
  }

  return payload.data;
}
