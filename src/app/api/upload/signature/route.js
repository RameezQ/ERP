import { NextRequest, NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

// Server-side only credentials
const s3Client = new S3Client({
  region: process.env.S3_REGION,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
  },
});

const BUCKET_NAME = process.env.S3_BUCKET;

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
    const {
      signatureData,
      folderName = "signatures",
      value,
    } = await request.json();

    if (!signatureData) {
      return NextResponse.json(
        { error: "No signature data provided" },
        { status: 400 }
      );
    }

    // Convert base64 to buffer
    const base64Data = signatureData.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Data, "base64");

    const uniqueFileName = `${folderName}/signature-${generateUUID()}.png`;

    const params = {
      Bucket: BUCKET_NAME,
      Key: uniqueFileName,
      Body: buffer,
      ContentType: "image/png",
    };

    const command = new PutObjectCommand(params);
    await s3Client.send(command);

    const fileUrl = `https://${BUCKET_NAME}.s3.${process.env.S3_REGION}.amazonaws.com/${uniqueFileName}`;

    const responseData = {
      url: fileUrl,
      key: uniqueFileName,
      uploadedAt: new Date(),
    };

    return NextResponse.json({ success: true, signature: responseData });
  } catch (error) {
    console.error("Signature Upload Error:", error);
    return NextResponse.json(
      { error: "Signature upload failed", details: error.message },
      { status: 500 }
    );
  }
}
