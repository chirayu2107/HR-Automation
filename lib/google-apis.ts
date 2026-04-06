import { google } from "googleapis";
import { OAuth2Client } from "google-auth-library";

export function getOAuth2Client() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID!,
    process.env.GOOGLE_CLIENT_SECRET!,
    `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/api/auth/callback/google`
  );
}

export function getAuthenticatedClient(accessToken: string, refreshToken?: string) {
  const client = getOAuth2Client();
  client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  return client;
}

export async function sendEmail(
  auth: OAuth2Client,
  to: string,
  subject: string,
  body: string
) {
  try {
    const gmail = google.gmail({ version: "v1", auth });

    const message = [
      `From: ${process.env.GMAIL_FROM_EMAIL || "automation@example.com"}`,
      `To: ${to}`,
      `Subject: =?utf-8?B?${Buffer.from(subject).toString("base64")}?=`,
      "MIME-Version: 1.0",
      'Content-Type: text/html; charset="utf-8"',
      "Content-Transfer-Encoding: 7bit",
      "",
      body,
    ]
      .join("\n")
      .trim();

    const encodedMessage = Buffer.from(message)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    const result = await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: encodedMessage,
      },
    });

    return result.data;
  } catch (error) {
    console.error("Error sending email:", error);
    throw error;
  }
}

export async function applyGmailLabel(
  auth: OAuth2Client,
  messageId: string,
  labelName: string
) {
  try {
    const gmail = google.gmail({ version: "v1", auth });

    // First, get or create the label
    const labelsResponse = await gmail.users.labels.list({
      userId: "me",
    });

    let labelId = labelsResponse.data.labels?.find(
      (l) => l.name === labelName
    )?.id;

    if (!labelId) {
      const newLabelResponse = await gmail.users.labels.create({
        userId: "me",
        requestBody: {
          name: labelName,
          labelListVisibility: "labelShow",
          messageListVisibility: "show",
        },
      });
      labelId = newLabelResponse.data.id!;
    }

    // Apply the label to the message
    await gmail.users.messages.modify({
      userId: "me",
      id: messageId,
      requestBody: {
        addLabelIds: [labelId],
      },
    });

    return { success: true, labelId };
  } catch (error) {
    console.error("Error applying label:", error);
    throw error;
  }
}

export async function getSheetData(
  auth: OAuth2Client,
  spreadsheetId: string,
  range: string
) {
  try {
    const sheets = google.sheets({ version: "v4", auth });

    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range,
    });

    return response.data.values || [];
  } catch (error) {
    console.error("Error getting sheet data:", error);
    throw error;
  }
}

export async function updateSheetData(
  auth: OAuth2Client,
  spreadsheetId: string,
  range: string,
  values: any[][]
) {
  try {
    const sheets = google.sheets({ version: "v4", auth });

    const response = await sheets.spreadsheets.values.update({
      spreadsheetId,
      range,
      valueInputOption: "RAW",
      requestBody: {
        values,
      },
    });

    return response.data;
  } catch (error) {
    console.error("Error updating sheet:", error);
    throw error;
  }
}

export interface ParsedSheetData {
  headers: string[];
  rows: Record<string, any>[];
}

export function parseSheetData(data: any[][]): ParsedSheetData {
  if (!data || data.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = data[0];
  const rows = data.slice(1).map((row) => {
    const obj: Record<string, any> = {};
    headers.forEach((header, index) => {
      obj[header] = row[index] || "";
    });
    return obj;
  });

  return { headers, rows };
}

export function interpolateTemplate(
  template: string,
  variables: Record<string, string>
) {
  let result = template;
  Object.entries(variables).forEach(([key, value]) => {
    result = result.replace(new RegExp(`{{${key}}}`, "g"), value);
  });
  return result;
}
