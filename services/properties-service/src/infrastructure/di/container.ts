import { GetUserHosting } from "../../application/use-cases/admin/get-user-hosting.use-case.js";
import { queueHostApproval } from "../approval-relay.js";
import { FavoritesUseCase } from "../../application/use-cases/favorites.use-case.js";
import { MongoFavoriteRepository } from "../repositories/mongo-favorite.repository.js";
import { createPropertyServer } from "../../presentation/grpc/property.grpc-controller.js";

import { MongoHostApplicationRepository } from "../repositories/mongo-host-application.repository.js";
import { GetAdminDashboardUseCase } from "../../application/use-cases/admin/get-admin-dashboard.use-case.js";

import { SubmitHostApplicationUseCase } from "../../application/use-cases/submit-host-application.use-case.js";

import { GetMyHostApplicationUseCase } from "../../application/use-cases/get-my-host-application.use-case.js";

import { UploadHostApplicationDocumentUseCase } from "../../application/use-cases/upload-host-application-document.use-case.js";

import { GetHostApplicationDocumentUseCase } from "../../application/use-cases/get-host-application-document.use-case.js";

import { HostApplicationController } from "../../presentation/controllers/host-application.controller.js";

import { GetMyHostApplicationController } from "../../presentation/controllers/get-my-host-application.controller.js";

import { HostApplicationDocumentController } from "../../presentation/controllers/host-application-document.controller.js";

import { JwtAccessTokenVerifier } from "../security/jwt-access-token-verifier.js";

import { AuthenticateMiddleware } from "../../presentation/middleware/authenticate.middleware.js";

import { LocalHostDocumentStorage } from "../storage/local-host-document.storage.js";

import { MongoHostApplicationDocumentRepository } from "../repositories/mongo-host-application-document.repository.js";

import { UpdateAndResubmitHostApplicationUseCase } from "../../application/use-cases/update-and-resubmit-host-application.use-case.js";

import { GetHostApplicationsUseCase } from "../../application/use-cases/admin/get-host-applications.use-case.js";

import { AdminHostApplicationController } from "../../presentation/controllers/admin-host-application.controller.js";

import { AuthorizeAdminMiddleware } from "../../presentation/middleware/authorize-admin.middleware.js";

import { GetHostApplicationByIdUseCase } from "../../application/use-cases/admin/get-host-application-by-id.use-case.js";

import { AdminHostApplicationDetailsController } from "../../presentation/controllers/admin-host-application-details.controller.js";

import { ReviewHostApplicationUseCase } from "../../application/use-cases/admin/review-host-application.use-case.js";

import { AdminHostApplicationReviewController } from "../../presentation/controllers/admin-host-application-review.controller.js";

import { GetAdminHostApplicationDocumentUseCase } from "../../application/use-cases/admin/get-admin-host-application-document.use-case.js";

import { AdminHostApplicationDocumentController } from "../../presentation/controllers/admin-host-application-document.controller.js";

import { AuthServiceHostRoleAssigner } from "../clients/auth-service-host-role-assigner.js";


import { MongoPropertyRepository } from "../repositories/mongo-property.repository.js";
import { CloudinaryImageStorage } from "../storage/cloudinary-image-storage.js";

import { CreatePropertyUseCase } from "../../application/use-cases/host/create-property.use-case.js";
import { GetMyPropertiesUseCase } from "../../application/use-cases/host/get-my-properties.use-case.js";
import { GetMyPropertyByIdUseCase } from "../../application/use-cases/host/get-my-property-by-id.use-case.js";
import { UpdatePropertyUseCase } from "../../application/use-cases/host/update-property.use-case.js";
import { DeletePropertyUseCase } from "../../application/use-cases/host/delete-property.use-case.js";

import { UploadPropertyImageUseCase } from "../../application/use-cases/host/upload-property-image.use-case.js";
import { RemovePropertyImageUseCase } from "../../application/use-cases/host/remove-property-image.use-case.js";

import { PropertyController } from "../../presentation/controllers/property.controller.js";
import { PropertyImageController } from "../../presentation/controllers/property-image.controller.js";
import { AuthorizeHostMiddleware } from "../../presentation/middleware/authorize-host.middleware.js";


import { SubmitPropertyForReviewUseCase } from "../../application/use-cases/host/submit-property-for-review.use-case.js";

import { GetAdminPropertiesUseCase } from "../../application/use-cases/admin/get-admin-properties.use-case.js";

import { GetAdminPropertyByIdUseCase } from "../../application/use-cases/admin/get-admin-property-by-id.use-case.js";

import { ReviewPropertyUseCase } from "../../application/use-cases/admin/review-property.use-case.js";

import { AdminPropertyController } from "../../presentation/controllers/admin-property.controller.js";

import { GetPublishedPropertiesUseCase } from "../../application/use-cases/public/get-published-properties.use-case.js";

import { GetPublishedPropertyByIdUseCase } from "../../application/use-cases/public/get-published-property-by-id.use-case.js";

import { SearchPublishedPropertiesUseCase } from "../../application/use-cases/public/search-published-properties.use-case.js";

import { PublicPropertyController } from "../../presentation/controllers/public-property.controller.js";

import { MongoHostAccountRepository } from "../repositories/mongo-host-account.repository.js";
// --------------------------------------------------
// Repositories
// --------------------------------------------------

const hostApplicationRepository =
  new MongoHostApplicationRepository();

const hostDocumentStorage =
  new LocalHostDocumentStorage();

const hostApplicationDocumentRepository =
  new MongoHostApplicationDocumentRepository(
    hostDocumentStorage,
  );

const hostAccountRepository =
  new MongoHostAccountRepository();

// --------------------------------------------------
// Use cases
// --------------------------------------------------

export const submitHostApplicationUseCase =
  new SubmitHostApplicationUseCase(
    hostApplicationRepository,
    hostApplicationDocumentRepository,
    hostAccountRepository,
  );


export const updateAndResubmitHostApplicationUseCase =
  new UpdateAndResubmitHostApplicationUseCase(
    hostApplicationRepository,
    hostApplicationDocumentRepository,
  );

export const getMyHostApplicationUseCase =
  new GetMyHostApplicationUseCase(
    hostApplicationRepository,
  );

export const uploadHostApplicationDocumentUseCase =
  new UploadHostApplicationDocumentUseCase(
    hostApplicationDocumentRepository,
  );

export const getHostApplicationDocumentUseCase =
  new GetHostApplicationDocumentUseCase(
    hostApplicationDocumentRepository,
  );

// --------------------------------------------------
// Admin use cases
// --------------------------------------------------

export const getHostApplicationsUseCase =
  new GetHostApplicationsUseCase(hostApplicationRepository);

export const getHostApplicationByIdUseCase =
  new GetHostApplicationByIdUseCase(hostApplicationRepository);



const authServiceBaseUrl = process.env.AUTH_SERVICE_INTERNAL_URL;
const internalServiceSecret = process.env.INTERNAL_SERVICE_SECRET;

if (!authServiceBaseUrl) {
  throw new Error("AUTH_SERVICE_INTERNAL_URL is not defined");
}

if (!internalServiceSecret) {
  throw new Error("INTERNAL_SERVICE_SECRET is not defined");
}

const hostRoleAssigner = new AuthServiceHostRoleAssigner(
  authServiceBaseUrl,
  internalServiceSecret,
);


export const reviewHostApplicationUseCase =
  new ReviewHostApplicationUseCase(
    hostApplicationRepository,
    hostAccountRepository,
    hostRoleAssigner,
    queueHostApproval,
  );

export const getAdminHostApplicationDocumentUseCase =
  new GetAdminHostApplicationDocumentUseCase(
    hostApplicationRepository,
    hostApplicationDocumentRepository,
  );

// --------------------------------------------------
// Controllers
// --------------------------------------------------

export const hostApplicationController =
  new HostApplicationController(
    submitHostApplicationUseCase,
    updateAndResubmitHostApplicationUseCase,
  );

export const getMyHostApplicationController =
  new GetMyHostApplicationController(
    getMyHostApplicationUseCase,
  );

export const hostApplicationDocumentController =
  new HostApplicationDocumentController(
    uploadHostApplicationDocumentUseCase,
    getHostApplicationDocumentUseCase,
  );

export const adminHostApplicationController =
  new AdminHostApplicationController(getHostApplicationsUseCase);

export const adminHostApplicationDetailsController =
  new AdminHostApplicationDetailsController(
    getHostApplicationByIdUseCase,
  );

export const adminHostApplicationReviewController =
  new AdminHostApplicationReviewController(
    reviewHostApplicationUseCase,
  );

export const adminHostApplicationDocumentController =
  new AdminHostApplicationDocumentController(
    getAdminHostApplicationDocumentUseCase,
  );

// --------------------------------------------------
// Authentication
// --------------------------------------------------

const jwtAccessSecret = process.env.JWT_ACCESS_SECRET;

if (!jwtAccessSecret) {
  throw new Error("JWT_ACCESS_SECRET is not defined");
}

const accessTokenVerifier =
  new JwtAccessTokenVerifier(jwtAccessSecret);

export const authenticateMiddleware =
  new AuthenticateMiddleware(accessTokenVerifier);


// --------------------------------------------------
// Admin authorization
// --------------------------------------------------

export const authorizeAdminMiddleware =
  new AuthorizeAdminMiddleware();




// --------------------------------------------------
// Property repositories and services
// --------------------------------------------------

const propertyRepository = new MongoPropertyRepository();
export const favoritesUseCase = new FavoritesUseCase(new MongoFavoriteRepository(), propertyRepository);
export const createPropertiesGrpc = (token: string) => createPropertyServer(propertyRepository, token);

export const getAdminDashboardUseCase = new GetAdminDashboardUseCase(
  hostApplicationRepository,
  propertyRepository,
);

const propertyImageStorage = new CloudinaryImageStorage();

// --------------------------------------------------
// Property use cases
// --------------------------------------------------

export const createPropertyUseCase =
  new CreatePropertyUseCase(propertyRepository);

export const getMyPropertiesUseCase =
  new GetMyPropertiesUseCase(propertyRepository);

export const getMyPropertyByIdUseCase =
  new GetMyPropertyByIdUseCase(propertyRepository);

export const updatePropertyUseCase =
  new UpdatePropertyUseCase(propertyRepository);

export const deletePropertyUseCase =
  new DeletePropertyUseCase(
    propertyRepository,
    propertyImageStorage,
  );

export const uploadPropertyImageUseCase =
  new UploadPropertyImageUseCase(
    propertyRepository,
    propertyImageStorage,
  );

export const removePropertyImageUseCase =
  new RemovePropertyImageUseCase(
    propertyRepository,
    propertyImageStorage,
  );

export const submitPropertyForReviewUseCase =
  new SubmitPropertyForReviewUseCase(propertyRepository);

  export const getPublishedPropertiesUseCase =
  new GetPublishedPropertiesUseCase(propertyRepository);

export const getPublishedPropertyByIdUseCase =
  new GetPublishedPropertyByIdUseCase(propertyRepository);

export const searchPublishedPropertiesUseCase =
  new SearchPublishedPropertiesUseCase(propertyRepository);


  // --------------------------------------------------
// Admin property review use cases
// --------------------------------------------------

export const getAdminPropertiesUseCase =
  new GetAdminPropertiesUseCase(propertyRepository);

export const getAdminPropertyByIdUseCase =
  new GetAdminPropertyByIdUseCase(propertyRepository);

export const reviewPropertyUseCase =
  new ReviewPropertyUseCase(propertyRepository);

// --------------------------------------------------
// adminPropertyController property controller
// --------------------------------------------------

export const adminPropertyController =
  new AdminPropertyController(
    getAdminPropertiesUseCase,
    getAdminPropertyByIdUseCase,
    reviewPropertyUseCase,
  );

// --------------------------------------------------
// Property controllers
// --------------------------------------------------

export const propertyController = new PropertyController(
  createPropertyUseCase,
  getMyPropertiesUseCase,
  getMyPropertyByIdUseCase,
  updatePropertyUseCase,
  deletePropertyUseCase,
  submitPropertyForReviewUseCase,
);

export const propertyImageController = new PropertyImageController(
  uploadPropertyImageUseCase,
  removePropertyImageUseCase,
);

export const publicPropertyController =
  new PublicPropertyController(
    getPublishedPropertiesUseCase,
    getPublishedPropertyByIdUseCase,
    searchPublishedPropertiesUseCase,
  );

// --------------------------------------------------
// Host authorization
// --------------------------------------------------

export const authorizeHostMiddleware =
  new AuthorizeHostMiddleware();

export const getUserHosting = new GetUserHosting(propertyRepository, hostApplicationRepository);
