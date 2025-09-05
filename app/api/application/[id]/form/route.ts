import { NextResponse } from "next/server";
import clientPromise from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";
import jwt from "jsonwebtoken";

// reuse your existing getUserFromReq function
async function getUserFromReq(
  req: Request
): Promise<{ userId: string } | null> {
  try {
    const cookieHeader = req.headers.get("cookie") || "";
    const getCookie = (name: string) => {
      const match = cookieHeader.match(
        new RegExp("(^|; )" + name + "=([^;]+)")
      );
      return match ? decodeURIComponent(match[2]) : null;
    };

    const token =
      getCookie("token") || getCookie("authToken") || getCookie("session");
    if (!token) return null;

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.warn(
        "JWT_SECRET not set in env — getUserFromReq cannot verify token."
      );
      return null;
    }

    const payload = jwt.verify(token, secret) as any;
    // adjust to your token's payload shape
    const userId = payload?.sub || payload?.userId || payload?.id;
    if (!userId) return null;
    return { userId: String(userId) };
  } catch (err) {
    console.warn("getUserFromReq failed:", (err as Error).message);
    return null;
  }
}

export async function PUT(request: Request) {
  try {
    const url = new URL(request.url);
    const pathParts = url.pathname.split("/"); // e.g., ['', 'api', 'application', ':id', 'form']
    const applicationId = pathParts[3]; // index 3 = applicationId

    if (!applicationId) {
      return NextResponse.json(
        { error: "Missing applicationId in URL" },
        { status: 400 }
      );
    }

    const user = await getUserFromReq(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { formData, formSchemaVersion = null } = body ?? {};

    if (!formData) {
      return NextResponse.json(
        { error: "Missing required field: formData" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db("mydatabase");
    const applications = db.collection("applications");

    // Find the application
    const appDoc = await applications.findOne({
      _id: new ObjectId(applicationId),
    });
    if (!appDoc) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    // Ownership check
    if (String(appDoc.userId) !== String(user.userId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Update form data
    const updateResult = await applications.updateOne(
      { _id: new ObjectId(applicationId) },
      {
        $set: {
          formData,
          formSubmitted: true,
          formSchemaVersion,
          updatedAt: new Date(),
        },
      }
    );

    if (updateResult.modifiedCount === 0) {
      return NextResponse.json({ success: false, message: "No changes made" });
    }

    return NextResponse.json({
      success: true,
      message: "Form updated successfully",
    });
  } catch (err) {
    console.error("PUT /api/application/:id/form error:", err);
    return NextResponse.json(
      { error: "Failed to update form" },
      { status: 500 }
    );
  }
}
