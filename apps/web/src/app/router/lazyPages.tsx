import { lazy } from "react";


// Authentication pages
export const RegisterPage = lazy(
  () => import("../../features/auth/pages/RegisterPage")
);

export const VerifyEmailPage = lazy(
  () => import("../../features/auth/pages/VerifyEmailPage")
);

export const LoginPage = lazy(
  () => import("../../features/auth/pages/LoginPage")
);

export const ForgotPasswordPage = lazy(
  () => import("../../features/auth/pages/ForgotPasswordPage")
);

export const VerifyResetOtpPage = lazy(
  () => import("../../features/auth/pages/VerifyResetOtpPage")
);

export const ResetPasswordPage = lazy(
  () => import("../../features/auth/pages/ResetPasswordPage")
);

// Home and property discovery pages
export const FavoritesPage = lazy(
  () => import("../../features/favorites/pages/FavoritesPage")
);

export const HomePage = lazy(
  () => import("../../features/home/pages/HomePage")
);

export const SearchResultsPage = lazy(
  () => import("../../features/home/pages/SearchResultsPage")
);

export const StayDetailsPage = lazy(
  () => import("../../features/home/pages/StayDetailsPage")
);

// Profile pages
export const ProfilePage = lazy(
  () => import("../../features/profile/pages/ProfilePage")
);

export const EditProfilePage = lazy(
  () => import("../../features/profile/pages/EditProfilePage")
);


export const ChangePasswordPage = lazy(
  () => import("../../features/profile/pages/ChangePasswordPage")
);

export const ChangeEmailPage = lazy(
  () => import("../../features/profile/pages/ChangeEmailPage")
);

// Host application
export const HostApplicationPage = lazy(
  () => import("../../features/host-application/pages/HostApplicationPage")
);

// Host pages
export const HostCustomersPage = lazy(() => import("../../features/host/pages/HostCustomersPage"));

export const HostDashboardPage = lazy(
  () => import("../../features/host/pages/HostDashboardPage")
);

export const HostPropertiesPage = lazy(
  () => import("../../features/host/pages/HostPropertiesPage")
);

export const HostPropertyFormPage = lazy(
  () => import("../../features/host/pages/HostPropertyFormPage")
);

export const HostBookingsPage = lazy(
  () => import("../../features/host/pages/HostBookingsPage")
);

export const HostBookingDetailsPage = lazy(
  () => import("../../features/host/pages/HostBookingDetailsPage")
);

// Admin pages
export const AdminDashboardPage = lazy(
  () => import("../../features/admin/pages/AdminDashboardPage")
);

export const AdminHostApplicationsPage = lazy(
  () => import("../../features/admin/pages/AdminHostApplicationsPage")
);

export const AdminHostApplicationDetailsPage = lazy(
  () => import("../../features/admin/pages/AdminHostApplicationDetailsPage")
);

export const AdminPropertiesPage = lazy(
  () => import("../../features/admin/pages/AdminPropertiesPage")
);

export const AdminPropertyDetailsPage = lazy(
  () => import("../../features/admin/pages/AdminPropertyDetailsPage")
);

// Booking pages
export const BookingCheckoutPage = lazy(
  () => import("../../features/booking/pages/BookingCheckoutPage")
);

export const MyTripsPage = lazy(
  () => import("../../features/booking/pages/MyTripsPage")
);

export const TripDetailsPage = lazy(
  () => import("../../features/booking/pages/TripDetailsPage")
);


export const AdminUsersPage = lazy(() => import("../../features/admin/pages/AdminUsersPage"));
export const AdminUserDetailsPage = lazy(() => import("../../features/admin/pages/AdminUserDetailsPage"));
