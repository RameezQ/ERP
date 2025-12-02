import { NextRequest, NextResponse } from "next/server";
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

// Server-side only credentials (no NEXT_PUBLIC_ prefix)
const s3Client = new S3Client({
  region: process.env.S3_REGION,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.S3_BUCKET;

// Debug: Log environment variables (remove in production)
console.log("S3 Environment Check:", {
  region: process.env.S3_REGION,
  bucket: process.env.S3_BUCKET,
  accessKeyExists: !!process.env.S3_ACCESS_KEY_ID,
  accessKeyPrefix: process.env.S3_ACCESS_KEY_ID?.substring(0, 8) + "...",
  secretKeyExists: !!process.env.S3_SECRET_ACCESS_KEY,
});

// Generate UUID helper
const generateUUID = () => {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c == "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folderName = formData.get("folderName") || "GMS";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file size (20MB limit)
    const maxSize = 20 * 1024 * 1024; // 20MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File size exceeds 20MB limit" },
        { status: 400 }
      );
    }

    const sanitizedFileName = file.name.replace(/\s+/g, "-");
    const uniqueFileName = `${
      folderName ? `${folderName}/` : ""
    }${generateUUID()}-${sanitizedFileName}`;

    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    const params = {
      Bucket: BUCKET_NAME,
      Key: uniqueFileName,
      Body: uint8Array,
      ContentType: file.type,
    };

    const command = new PutObjectCommand(params);
    await s3Client.send(command);

    const fileUrl = `https://${BUCKET_NAME}.s3.${process.env.S3_REGION}.amazonaws.com/${uniqueFileName}`;

    const responseData = {
      name: file.name,
      url: fileUrl,
      key: uniqueFileName,
      type: file.type,
      size: file.size,
      uploadedAt: new Date(),
    };

    return NextResponse.json({ success: true, file: responseData });
  } catch (error) {
    console.error("S3 Upload Error:", error);
    return NextResponse.json(
      { error: "Upload failed", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    const fileKey = searchParams.get("key");

    if (!fileKey) {
      return NextResponse.json(
        { error: "File key is required" },
        { status: 400 }
      );
    }

    const params = {
      Bucket: BUCKET_NAME,
      Key: fileKey,
    };

    const command = new DeleteObjectCommand(params);
    await s3Client.send(command);

    return NextResponse.json({
      success: true,
      message: "File deleted successfully",
    });
  } catch (error) {
    console.error("S3 Delete Error:", error);
    return NextResponse.json(
      { error: "Delete failed", details: error.message },
      { status: 500 }
    );
  }
}
