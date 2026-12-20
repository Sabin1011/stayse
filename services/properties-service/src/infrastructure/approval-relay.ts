import { publishEmailEvent } from "@stayse/contracts/transactional-email";
import { HostApplicationModel } from "./database/mongodb/models/host-application.model.js";
import { PropertyModel } from "./database/mongodb/models/property.model.js";

export async function queueHostApproval(applicationId: string) {
  await HostApplicationModel.updateOne(
    { _id: applicationId, approvalPublished: { $ne: true }, approvalPendingAt: { $exists: false } },
    { $set: { approvalPendingAt: new Date() } },
    { timestamps: false },
  );
}

export async function flushApprovals() {
  const pending = { approvalPendingAt: { $exists: true } };
  const fields = "hostId +approvalPendingAt";
  const [properties, applications] = await Promise.all([
    PropertyModel.find(pending).select(fields).limit(10).lean(),
    HostApplicationModel.find(pending).select(fields).limit(10).lean(),
  ]);
  for (const property of properties) {
    const propertyId = String(property._id);
    await publishEmailEvent({
      id: "property.approved:" + propertyId, version: 1, type: "property.approved",
      correlationId: propertyId, occurredAt: property.approvalPendingAt!.toISOString(),
      payload: { propertyId, hostId: property.hostId },
    });
    await PropertyModel.updateOne({ _id: property._id },
      { $unset: { approvalPendingAt: 1 } }, { timestamps: false });
  }
  for (const application of applications) {
    const applicationId = String(application._id);
    await publishEmailEvent({
      id: "host.application.approved:" + applicationId, version: 1, type: "host.application.approved",
      correlationId: applicationId, occurredAt: application.approvalPendingAt!.toISOString(),
      payload: { applicationId, userId: application.hostId },
    });
    await HostApplicationModel.updateOne({ _id: application._id },
      { $unset: { approvalPendingAt: 1 }, $set: { approvalPublished: true } }, { timestamps: false });
  }
}
