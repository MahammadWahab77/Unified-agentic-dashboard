import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

export async function generateAiRemark(lead: any, activities: any[]) {
    // Determine priority, effort, remarks...
    const prompt = `
You are an expert Onboarding Manager assistant.
Review the following Lead Details and Task Activities.
Calculate a priority score (0-100) and priority bucket (P0 Critical, P1 High, P2 Medium, P3 Low) based on these rules:
- Red flag exists: +30
- Follow-up overdue: +25
- Follow-up due today: +15
- Payment done but NBFC application not created: +30
- Payment done but NBFC status blank/pending: +25
- KYC submitted but EMI setup not done: +30
- NBFC approved but EMI setup pending: +30
- Partial payment exists and further action is pending: +20
- First successful call not done: +20
- No recent call in last 2 days: +15
- No call attempted: +25
- 3 or more unsuccessful calls and no successful call: +15
- Parent call pending: +15
- Document delay exists: +20
- Loan resistance exists: +25
- Will pay later exists: +15
- Will setup later exists: +15
- Negative sentiment exists: +20
- Remarks missing: +15
- Remarks vague: +10

Evaluate Effort Quality (Strong, Medium, Weak, Misaligned, No Effort).
Evaluate Remarks Quality (Missing, Vague, Useful, Critical, Outdated).
Identify the Blocker Reason.
Recommend a clear Next Best Action.
Generate an AI Lead Remark in the format: "[Priority]: [Reason]. PRE effort is [Effort Quality]. Remarks are [Remarks Quality]. Immediate action: [Next Best Action]."

Input Data:
Lead: ${JSON.stringify(lead)}
Activities: ${JSON.stringify(activities)}

Return ONLY JSON matching this format:
{
  "ai_priority": "P0 Critical", // or P1 High, P2 Medium, P3 Low
  "priority_score": 85,
  "priority_reason": "Explanation...",
  "effort_quality": "Weak Effort",
  "effort_score": 30,
  "remarks_quality": "Vague",
  "blocker_reason": "Payment done but NBFC pending",
  "ai_lead_remark": "[Priority]: [Reason]. PRE effort is [Effort Quality]. Remarks are [Remarks Quality]. Immediate action: [Next Best Action].",
  "next_best_action": "Call student...",
  "manager_escalation_required": true
}
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error('Gemini error', error);
    return null;
  }
}
