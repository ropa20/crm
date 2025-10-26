import { NextResponse } from "next/server";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import clientPromise from "@/app/lib/mongodb";

// Utility: extract user from cookies (reused from /api/application)
async function getUserFromReq(req: Request): Promise<{ userId: string } | null> {
  try {
    const cookieHeader = req.headers.get("cookie") || "";
    const getCookie = (name: string) => {
      const match = cookieHeader.match(new RegExp("(^|; )" + name + "=([^;]+)"));
      return match ? decodeURIComponent(match[2]) : null;
    };

    const token = getCookie("token") || getCookie("authToken") || getCookie("session");
    if (!token) return null;

    const secret = process.env.JWT_SECRET;
    if (!secret) return null;

    const payload = jwt.verify(token, secret) as any;
    const userId = payload?.sub || payload?.userId || payload?.id;
    if (!userId) return null;

    return { userId: String(userId) };
  } catch (err) {
    console.warn("getUserFromReq failed:", (err as Error).message);
    return null;
  }
}

// Check if user has purchased APS service
async function hasVideoAccess(userId: string): Promise<boolean> {
  try {
    const client = await clientPromise;
    const db = client.db("mydatabase");
    const applications = db.collection("applications");

    const apsPurchase = await applications.findOne({
      userId: new ObjectId(userId), // Convert userId to ObjectId
      serviceName: "APS",
      status: { $in: ["SUBMITTED", "ACTIVE"] }, // Adjust status as needed
    });

    return !!apsPurchase;
  } catch (error) {
    console.error("Error checking APS purchase:", error);
    return false;
  }
}

export async function GET(request: Request) {
  try {
    // Get user from cookies
    const user = await getUserFromReq(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized: Missing or invalid token" }, { status: 401 });
    }

    // Check if user has access
    const hasAccess = await hasVideoAccess(user.userId);
    if (!hasAccess) {
      return NextResponse.json({ error: "Forbidden: You have not purchased the APS service" }, { status: 403 });
    }

    const url = new URL(request.url);
    const key = url.searchParams.get("key");

    if (!key) {
      return NextResponse.json({ error: "Key is required" }, { status: 400 });
    }

    const s3Client = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    });

    const command = new GetObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET_NAME_PRIVATE,
      Key: key,
    });

    const presignedUrl = await getSignedUrl(s3Client, command, {
      expiresIn: 3600, // URL valid for 1 hour
    });

    return NextResponse.json({ url: presignedUrl });
  } catch (error) {
    console.error("Error generating presigned URL:", error);
    return NextResponse.json(
      { error: "Failed to generate video URL" },
      { status: 500 }
    );
  }
}