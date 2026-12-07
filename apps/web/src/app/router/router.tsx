import { createBrowserRouter } from "react-router-dom";

import RegisterPage from "../../features/auth/pages/RegisterPage";
import VerifyEmailPage from "../../features/auth/pages/VerifyEmailPage";
import LoginPage from "../../features/auth/pages/LoginPage";
import HomePage from "../../features/home/pages/HomePage";

import ProtectedRoute from "./ProtectedRoute";
import RoleBasedRoute from "./RoleBasedRoute";

import ForgotPasswordPage from "../../features/auth/pages/ForgotPasswordPage";
import VerifyResetOtpPage from "../../features/auth/pages/VerifyResetOtpPage";
import ResetPasswordPage from "../../features/auth/pages/ResetPasswordPage";
import SearchResultsPage from "../../features/home/pages/SearchResultsPage";

import ProfilePage from "../../features/profile/pages/ProfilePage";
import EditProfilePage from "../../features/profile/pages/EditProfilePage";
import HostApplicationPage from "../../features/host-application/pages/HostApplicationPage";

import HostLayout from "../../features/host/layout/HostLayout";
import HostDashboardPage from "../../features/host/pages/HostDashboardPage";

import AdminHostApplicationsPage from "../../features/admin/pages/AdminHostApplicationsPage";

import AdminDashboardPage from "../../features/admin/pages/AdminDashboardPage";
import AdminLayout from "../../features/admin/layout/AdminLayout";

import AdminHostApplicationDetailsPage from "../../features/admin/pages/AdminHostApplicationDetailsPage";

import HostPropertiesPage from "../../features/host/pages/HostPropertiesPage";
import HostPropertyFormPage from "../../features/host/pages/HostPropertyFormPage";

import AdminPropertiesPage from "../../features/admin/pages/AdminPropertiesPage";
import AdminPropertyDetailsPage from "../../features/admin/pages/AdminPropertyDetailsPage";

import StayDetailsPage from "../../features/home/pages/StayDetailsPage";

import GuestRoute from "./GuestRoute";
import ChangePasswordPage from "../../features/profile/pages/ChangePasswordPage";

import ChangeEmailPage from "../../features/profile/pages/ChangeEmailPage";

import BookingCheckoutPage from "../../features/booking/pages/BookingCheckoutPage";

import MyTripsPage from "../../features/booking/pages/MyTripsPage";
import TripDetailsPage from "../../features/booking/pages/TripDetailsPage";

import SiteLayout from "../../components/layout/SiteLayout";

import HostBookingsPage from "../../features/host/pages/HostBookingsPage";
import HostBookingDetailsPage from "../../features/host/pages/HostBookingDetailsPage";

export const router = createBrowserRouter([
  // Public routes

{
  element: <GuestRoute />,
  children: [
    {
      path: "/register",
      element: <RegisterPage />,
    },
    {
      path: "/verify-email",
      element: <VerifyEmailPage />,
    },
    {
      path: "/login",
      element: <LoginPage />,
    },
  ],
},


  // Authenticated routes
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <SiteLayout />,
        children: [
          { path: "/account/profile", element: <ProfilePage /> },
          { path: "/account/profile/edit", element: <EditProfilePage /> },
          { path: "/account/change-password", element: <ChangePasswordPage /> },
          { path: "/account/profile/change-email", element: <ChangeEmailPage /> },
          {
            element: <RoleBasedRoute allowedRoles={["guest", "host"]} />,
            children: [
              { path: "/", element: <HomePage /> },
              { path: "/search", element: <SearchResultsPage /> },
              { path: "/stays/:propertyId", element: <StayDetailsPage /> },
            ],
          },
          {
            element: <RoleBasedRoute allowedRoles={["guest"]} />,
            children: [
              { path: "/host-application", element: <HostApplicationPage /> },
              { path: "/checkout", element: <BookingCheckoutPage /> },
              { path: "/trips", element: <MyTripsPage /> },
              { path: "/trips/:bookingId", element: <TripDetailsPage /> },
            ],
          },
        ],
      },

      // Host routes
      {
        element: <RoleBasedRoute allowedRoles={["host"]} />,
        children: [
          {
            element: <HostLayout />,
            children: [
              {
                path: "/host/dashboard",
                element: <HostDashboardPage />,
              },
              {
                path: "/host/application",
                element: <HostApplicationPage />,
              },
              {
                path: "/host/properties",
                element: <HostPropertiesPage />,
              },
              {
                path: "/host/properties/new",
                element: <HostPropertyFormPage />,
              },
              {
                path: "/host/properties/:propertyId/edit",
                element: <HostPropertyFormPage />,
              },
              {
                path: "/host/bookings",
                element: <HostBookingsPage />,
              },
              {
                path: "/host/bookings/:bookingId",
                element: <HostBookingDetailsPage />,
              },
            ],
          },
        ],
      },

      // Admin routes
      {
        element: <RoleBasedRoute allowedRoles={["admin"]} />,
        children: [
          {
            element: <AdminLayout />,
            children: [
              {
                path: "/admin/dashboard",
                element: <AdminDashboardPage />,
              },
              {
                path: "/admin/host-applications",
                element: <AdminHostApplicationsPage />,
              },
              {
                path: "/admin/host-applications/:applicationId",
                element: <AdminHostApplicationDetailsPage />,
              },
              {
                path: "/admin/properties",
                element: <AdminPropertiesPage />,
              },
              {
                path: "/admin/properties/:propertyId",
                element: <AdminPropertyDetailsPage />,
              },

            ],
          },
        ],
      },


    ],
  },
  {
    path: "/forgot-password",
    element: <ForgotPasswordPage />,
  },
  {
    path: "/verify-reset-otp",
    element: <VerifyResetOtpPage />,
  },
  {
    path: "/reset-password",
    element: <ResetPasswordPage />,
  },
]);
