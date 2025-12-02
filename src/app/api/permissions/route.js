import { NextResponse } from "next/server";
import { getServerSession } from "@/lib/auth";
import { dbConnect } from "@/lib/dbConnect";
import Permission from "@/models/Permission";

export async function GET(request) {
  try {
    const session = await getServerSession();
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const { searchParams } = new URL(request.url);
    const moduleParam = searchParams.get("module");

    const query = { isActive: true };
    if (moduleParam) query.module = moduleParam;

    const permissions = await Permission.find(query).sort({
      module: 1,
      action: 1,
    });

    const groupedData = permissions.reduce((acc, perm) => {
      if (!acc[perm.module]) acc[perm.module] = [];
      acc[perm.module].push(perm);
      return acc;
    }, {});

    return NextResponse.json({
      success: true,
      data: permissions,
      groupedData,
      total: permissions.length,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch permissions" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession();
    if (!session)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const body = await request.json();
    const { name, module, action } = body;

    const permissionName = name || `${module}.${action}`;

    const existingPermission = await Permission.findOne({
      name: permissionName,
    });
    if (existingPermission) {
      return NextResponse.json(
        { error: "Permission already exists" },
        { status: 400 }
      );
    }

    const permission = await Permission.create({
      name: permissionName,
      module,
      action,
    });

    return NextResponse.json(
      {
        success: true,
        data: permission,
        message: "Permission created",
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create permission" },
      { status: 500 }
    );
  }
}
