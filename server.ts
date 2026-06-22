import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import jwt from "jsonwebtoken";
import { db } from "./src/db/index.js";
import { preDashboardUsers, auditLogs } from "./src/db/schema.js";
import { eq } from "drizzle-orm";
import { executeSoql } from "./src/server/salesforce.js";
import { generateAiRemark } from "./src/server/ai.js";

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_for_dev';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Setup DB: ensure dummy data exists if not present (for development purely)
  try {
     const users = db.select().from(preDashboardUsers).all();
     if (users.length === 0) {
        db.insert(preDashboardUsers).values({
           full_name: "John Doe (PRE)",
           registered_mobile: "9999999999",
           normalized_mobile: "9999999999",
           email: "john@example.com",
           role: "PRE",
           access_scope: "SELF",
           sf_user_id: "005000000000001",
           sf_user_name: "John PRE",
           is_active: true
        }).run();
        db.insert(preDashboardUsers).values({
           full_name: "Jane Smith (Admin)",
           registered_mobile: "8888888888",
           normalized_mobile: "8888888888",
           email: "jane@example.com",
           role: "ADMIN",
           access_scope: "ALL",
           is_active: true
        }).run();
        console.log("Seeded initial users: 9999999999 (PRE), 8888888888 (Admin)");
     }
  } catch(e) {
     console.error("DB setup issue: ", e);
  }

  // Middleware to authenticate JWT
  const authMiddleware = (req: any, res: any, next: any) => {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: "No token provided" });
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (err) {
      return res.status(401).json({ error: "Invalid token" });
    }
  };

  // API Routes
  app.post("/api/auth/staging-login", (req, res) => {
    const { loginId } = req.body;
    if (!loginId) return res.status(400).json({ error: "Mobile number or Email ID is required" });

    // Try to treat as email if contains @
    let isEmail = loginId.includes('@');
    
    let user;
    if (isEmail) {
       let normalizedEmail = loginId.trim().toLowerCase();
       user = db.select().from(preDashboardUsers).where(eq(preDashboardUsers.email, normalizedEmail)).get();
    } else {
       // Normalize mobile: remove spaces, hyphens
       let normalized = loginId.replace(/\s|-/g, '');
       if (normalized.startsWith('+91')) normalized = normalized.substring(3);
       else if (normalized.startsWith('91') && normalized.length === 12) normalized = normalized.substring(2);
       
       user = db.select().from(preDashboardUsers).where(eq(preDashboardUsers.normalized_mobile, normalized)).get();
    }

    db.insert(auditLogs).values({
       action: "Login Attempt",
       user_id: user?.id,
       role: user?.role,
       ip_address: req.ip,
       status: user ? (user.is_active ? "SUCCESS" : "FAILED_INACTIVE") : "FAILED_NOT_FOUND"
    }).run();

    if (!user) {
      return res.status(403).json({ error: "This mobile number or email ID is not registered for PRE dashboard access." });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: "Your dashboard access is inactive. Please contact admin." });
    }
    if ((user.role !== 'ADMIN') && (!user.sf_user_id && !user.sf_user_name)) {
      return res.status(403).json({ error: "Your Salesforce mapping is missing. Please contact admin." });
    }

    db.update(preDashboardUsers).set({ last_login_at: new Date() }).where(eq(preDashboardUsers.id, user.id)).run();

    const tokenPayload = {
      id: user.id,
      full_name: user.full_name,
      role: user.role,
      access_scope: user.access_scope,
      sf_user_id: user.sf_user_id,
      sf_user_name: user.sf_user_name,
      rm: user.registered_mobile || user.email
    };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '8h' });

    res.json({ token, user: tokenPayload });
  });

  app.get("/api/dashboard/onboarding-priority", authMiddleware, async (req: any, res: any) => {
    try {
      const u = req.user;
      let roleCondition = '';
      if (u.role === 'PRE') {
        roleCondition = `AND (BDA_PRE_Lookup__c = '${u.sf_user_id}' OR PRE__c = '${u.sf_user_name}' OR Onboarding_BDA__c = '${u.sf_user_name}')`;
      } else if (u.role === 'SM') {
        roleCondition = `AND (SM_BDM_PRE_Lookup__c = '${u.sf_user_id}' OR SM_BDM_ps__c = '${u.sf_user_name}')`; // Simplified for now since we don't have team sf_user_ids array easily
      } else if (u.role === 'MANAGER') {
        roleCondition = `AND (ASM_PRE_Lookup__c = '${u.sf_user_id}' OR ASM__c = '${u.sf_user_name}' OR POV_Manager__c = '${u.sf_user_name}' OR Success_Coach_Manager__c = '${u.sf_user_name}')`; 
      }

      const query = `
SELECT
Id, Name, record_valu__c, Custom_Id__c, Program_Registered_UID_PRE__c,
Student_PRE__c, Student_Number__c, Student_WhatsApp_Number__c, Student_Secondary_Number__c, EMAIL_PRE__c, PHONE_NUMBER__c,
Parent_Guardian_Full_Name_PRE__c, Parent_Guardian_Phone_Number_PRE__c, Parent_Phone_Number__c, Co_Applicant_Name__c, Co_Applicant_Phone_Number_PRE__c,
BDA_PRE_Lookup__c, BDA_ps__c, PRE__c, Onboarding_BDA__c,
SM_BDM_PRE_Lookup__c, SM_BDM_ps__c, ASM_PRE_Lookup__c, ASM__c, POV_Manager__c, Success_Coach_Manager__c,
Active__c, Current_Team_PRE__c, Onboarding_Status__c, Stage_PRE__c, Lead_Priority__c, Lead_Tag_Onboarding__c, Lead_Tag__c, Loan_Journey_Tags_PRE__c, PRE_Next_Action_PRE__c, Red_flag_PRE__c, User_Sentiment_PRE__c,
Payment_Done_PRE__c, Payment_Status__c, Current_Payment_Status__c, Current_Payment_Status_Date_Time__c, Payment_Date_Time__c, Down_Payment_Done_On_PRE__c, Seat_Reserved_Done_On_PRE__c, Full_Payment_Done_On_PRE__c, Amount_Payable_PRE__c, Amount_Paid_Till_Now_To_Nxtwave_PRE__c, Remaining_Amount_To_Be_Paid_PRE__c, Total_Amount_to_be_Paid__c, Product_Price__c, Partial_Paid_Status__c, Partial_amount_paid_date__c, Partial_amount_paid_to_company__c,
Choose_NBFC_PRE__c, Service_Provider__c, NBFC_Status__c, Application_Creation_in_NBFC_PRE__c, Application_Status__c, NBFC_Application_ID_PRE__c, Status_Of_Decision_in_NBFC_PRE__c, Status_of_Decision_PRE__c, Post_Approval_Status_PRE__c, KYC_Submission_Status_PRE__c, KYC_Submitted__c, KYC_Submission_Date_and_Time_PRE__c, KYC_Call_Status_PRE__c, EMI_Setup_Done_Checkbox_PRE__c, RTF_Approved__c, Emi_Setup_Date_Time__c, EMI_Setup_Date_by_JODO__c,
Latest_Call_Status__c, Call_Status__c, Latest_Call_Attempted_Date_PRE__c, First_Call_Attempted_Date_PRE__c, First_Successful_Call_Done_Date_PRE__c, Latest_Successful_Call_Done_Date_PRE__c, Latest_Student_Successful_Call_Date__c, Latest_Parent_Call_Attempt_Date_PRE__c, Latest_Parent_Call_Status_PRE__c, Latest_Parent_Successful_Call_Date__c, Total_Call_Counts_PRE__c, Total_Call_Done_PRE__c, Total_Successful_Call_Count__c, Total_Unsuccessful_Calls_PRE__c, Student_Attempt_Streak_PRE__c, Parent_Attempt_Streak_PRE__c, Average_Call_Duration__c,
Next_Followup_Date_Time_PRE__c, Next_Follow_Up_Date_And_Time_PRE__c, Follow_Up_Date_Time__c, Followup_For_NBFC_Call_PRE__c,
Documents_Causing_Delay_PRE__c, Reason_For_Will_Pay_Later_PRE__c, Reason_For_Will_Setup_Later_PRE__c, Reason_For_Will_Join_Later_PRE__c, Reason_For_Loan_Resistance_PRE__c, Reason_for_Not_Interested_PRE__c, Reason_For_Post_Sales_Dependency_PRE__c, Reason_For_Bank_Dependency_PRE__c, Loan_Queries_PRE__c, Program_Queries_PRE__c, EMI_Related_Queries__c,
Action_Items__c, Latest_Remarks__c, Overall_Remarks__c, Remarks_PRE__c, Remarks__c, Remarks_ps__c, NBFC_Call_Remarks_PRE__c, Lead_Resistance_Remarks_PRE__c, SM_Remarks_PRE__c, Onboarding_SM_BDM_Remarks_pre__c, Onboarding_SR_BDM_Remarks_pre__c, POV_Remarks__c,
Created_On_PRE__c, Assigned_On_PRE__c, Updated_BDA_Assigned_On__c, LastModifiedDate
FROM Academy_Onboarding_PRE__c
WHERE Active__c = TRUE
AND Current_Team_PRE__c = 'Onboarding'
AND (EMI_Setup_Done_Checkbox_PRE__c = FALSE OR EMI_Setup_Done_Checkbox_PRE__c = NULL)
AND (RTF_Approved__c = FALSE OR RTF_Approved__c = NULL)
AND (Onboarding_Status__c = NULL OR Onboarding_Status__c NOT IN ('EMI Setup Done','Disbursed','Rejected','Dropped','Refund','Closure','Internal Hold'))
AND (Partial_Paid_Status__c = NULL OR Partial_Paid_Status__c NOT IN ('Completed','Closed','No Action Required'))
${roleCondition}
ORDER BY Next_Followup_Date_Time_PRE__c ASC NULLS FIRST, Lead_Priority__c ASC NULLS LAST, Latest_Call_Attempted_Date_PRE__c ASC NULLS FIRST, LastModifiedDate DESC
LIMIT 50
`;
      
      const records = await executeSoql(query);
      
      // Simple mock AI processing here if needed, or send raw
      res.json({ records });
    } catch (e: any) {
      console.error(e);
      // Return empty array on failure (Salesforce conn might fail in dev)
      res.json({ records: [], warning: "Could not fetch from Salesforce, check credentials" });
    }
  });

  app.post("/api/dashboard/onboarding-lead/:id/ai-remark", authMiddleware, async (req: any, res: any) => {
    try {
        const leadId = req.params.id;
        
        let leadRecords = await executeSoql(`SELECT Id, Name, Stage_PRE__c, Payment_Status__c, NBFC_Status__c, KYC_Submitted__c, EMI_Setup_Done_Checkbox_PRE__c, Latest_Remarks__c FROM Academy_Onboarding_PRE__c WHERE Id='${leadId}'`);
        let tasks = [];
        try {
           tasks = await executeSoql(`SELECT Id, Subject, Status, Description FROM Task WHERE WhatId = '${leadId}' ORDER BY CreatedDate DESC LIMIT 20`);
        } catch(e) { }

        const result = await generateAiRemark(leadRecords[0] || {}, tasks);
        
        if (result) {
            res.json(result);
        } else {
            res.status(500).json({ error: "AI error" });
        }
    } catch(e) {
        res.status(500).json({ error: "Salesforce fetch error" });
    }
  });


  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
