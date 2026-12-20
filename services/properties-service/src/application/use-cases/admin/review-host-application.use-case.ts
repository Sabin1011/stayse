import type { HostApplication } from "../../../domain/entities/host-application.entity.js";

import type { HostApplicationRepository } from "../../interfaces/host-application.repository.js";
import type { HostRoleAssigner } from "../../interfaces/host-role-assigner.interface.js";

import { HostApplicationStatus } from "../../../domain/enums/host-application.enum.js";

import { HostAccount } from "../../../domain/entities/host-account.entity.js";

import type { HostAccountRepository } from "../../interfaces/host-account.repository.js";

import { HostAccountError } from "../../../domain/errors/host-account.error.js";

export type HostApplicationReviewAction =
  | "START_REVIEW"
  | "APPROVE"
  | "REJECT"
  | "REQUEST_CHANGES";

interface ReviewHostApplicationInput {
  applicationId: string;
  adminUserId: string;
  action: HostApplicationReviewAction;
  note?: string;
}

export class ReviewHostApplicationUseCase {
  constructor(
    private readonly hostApplicationRepository: HostApplicationRepository,
    private readonly hostAccountRepository: HostAccountRepository,
    private readonly hostRoleAssigner: HostRoleAssigner,
    private readonly queueApproval: (applicationId: string) => Promise<void>,
  ) {}

  async execute(input: ReviewHostApplicationInput) {
    const application =
      await this.hostApplicationRepository.findById(
        input.applicationId,
      );

    if (!application) {
      return null;
    }

    // An earlier approval may have persisted the application
    // and Host Account while Auth Service role assignment failed.
    // Re-running APPROVE safely completes the missing step.
    if (
      input.action === "APPROVE" &&
      application.props.status === HostApplicationStatus.APPROVED
    ) {
      const hostAccount =
        await this.ensureHostAccount(application);

      await this.hostRoleAssigner.assignHostRole(
        application.props.hostId,
      );

      await this.queueApproval(input.applicationId);
      return this.toResponse(application, hostAccount.id);
    }

    switch (input.action) {
      case "START_REVIEW":
        application.startReview(input.adminUserId);
        break;

      case "APPROVE":
        application.approve(
          input.adminUserId,
          input.note ?? "",
        );
        break;

      case "REJECT":
        application.reject(
          input.adminUserId,
          input.note ?? "",
        );
        break;

      case "REQUEST_CHANGES":
        application.requestChanges(
          input.adminUserId,
          input.note ?? "",
        );
        break;
    }

    const updatedApplication =
      await this.hostApplicationRepository.update(application);

    if (input.action === "APPROVE") {
      const hostAccount =
        await this.ensureHostAccount(updatedApplication);

      // Assign the role only after Host Account creation succeeds.
      await this.hostRoleAssigner.assignHostRole(
        updatedApplication.props.hostId,
      );

      await this.queueApproval(input.applicationId);
      return this.toResponse(
        updatedApplication,
        hostAccount.id,
      );
    }

    return this.toResponse(updatedApplication);
  }

  private async ensureHostAccount(
    application: HostApplication,
  ): Promise<HostAccount> {
    const applicationId = application.props.id;

    if (!applicationId) {
      throw new HostAccountError(
        "Approved application must have an ID",
      );
    }

    const userId = application.props.hostId;

    const existing =
      await this.hostAccountRepository.findByUserId(userId);

    if (existing) {
      if (
        existing.props.sourceApplicationId !== applicationId
      ) {
        throw new HostAccountError(
          "This user already has a Host Account linked to another application",
        );
      }

      return existing;
    }

    const newAccount =
      HostAccount.createFromApprovedApplication(application);

    try {
      return await this.hostAccountRepository.create(newAccount);
    } catch (error) {
      // Handle concurrent approval requests. The unique index
      // prevents duplicate accounts; retrieve the winning record.
      const accountAfterRace =
        await this.hostAccountRepository.findByUserId(userId);

      if (
        accountAfterRace &&
        accountAfterRace.props.sourceApplicationId === applicationId
      ) {
        return accountAfterRace;
      }

      throw error;
    }
  }

  private toResponse(
    application: HostApplication,
    hostAccountId: string | null = null,
  ) {
    const props = application.props;

    return {
      id: props.id,
      hostId: props.hostId,
      status: props.status,
      review: props.review,
      applicationHistory: props.applicationHistory,
      submittedAt: props.submittedAt,
      updatedAt: props.updatedAt,
      hostAccountId,
    };
  }
}