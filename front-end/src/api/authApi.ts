import axiosClient from "@/api/axiosClient";
import type {
  GoogleLoginRequest,
  GoogleLoginResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
  StaffProfile,
  UpdateMyStaffProfileRequest,
  UserInfo,
} from "@/types/auth.types";

export const authApi = {
  //POST /auth/login
  login: async (data: LoginRequest): Promise<LoginResponse> => {
    const response = await axiosClient.post<LoginResponse>("/auth/login", data);
    return response.data;
  },

  google: async (data: GoogleLoginRequest): Promise<GoogleLoginResponse> => {
    const response = await axiosClient.post<GoogleLoginResponse>(
      "/auth/google",
      data,
    );
    return response.data;
  },

  //POST /auth/register
  register: async (data: RegisterRequest): Promise<RegisterResponse> => {
    const response = await axiosClient.post<RegisterResponse>(
      "/auth/register",
      data,
    );
    return response.data;
  },

  //POST /auth/logout
  logout: async (refreshToken: string): Promise<void> => {
    await axiosClient.post("/auth/logout", { refreshToken });
  },

  //GET /auth/me
  getMe: async (): Promise<UserInfo> => {
    const response = await axiosClient.get<UserInfo>("/auth/me");
    return response.data;
  },

  //GET /auth/me/staff-profile
  getMyStaffProfile: async (): Promise<StaffProfile> => {
    const response = await axiosClient.get<StaffProfile>(
      "/auth/me/staff-profile",
    );
    return response.data;
  },

  //PUT /auth/me/staff-profile
  updateMyStaffProfile: async (
    data: UpdateMyStaffProfileRequest,
  ): Promise<StaffProfile> => {
    const response = await axiosClient.put<StaffProfile>(
      "/auth/me/staff-profile",
      data,
    );
    return response.data;
  },

  //POST /auth/forgot-password
  forgotPassword: async (email: string): Promise<void> => {
    await axiosClient.post("/auth/forgot-password", { email });
  },

  //POST /auth/verify-otp
  verifyOtp: async (email: string, otp: string): Promise<void> => {
    await axiosClient.post("/auth/verify-otp", { email, otp });
  },

  //POST /auth/verify-email
  verifyEmail: async (
    token: string,
  ): Promise<{
    success: boolean;
    linkedToExistingProfile: boolean;
    message: string;
  }> => {
    const response = await axiosClient.post("/auth/verify-email", { token });
    return response.data;
  },

  //POST /auth/resend-verification
  resendVerificationEmail: async (
    email: string,
  ): Promise<{ success: boolean; message: string }> => {
    const response = await axiosClient.post("/auth/resend-verification", {
      email,
    });
    return response.data;
  },

  // POST /auth/reset-password
  resetPassword: async (
    email: string,
    otp: string,
    newPassword: string,
    confirmNewPassword: string,
  ): Promise<void> => {
    await axiosClient.post("/auth/reset-password", {
      email,
      otp,
      newPassword,
      confirmNewPassword,
    });
  },

  // POST /auth/change-password
  changePassword: async (
    currentPassword: string,
    newPassword: string,
    confirmNewPassword: string,
  ): Promise<boolean> => {
    const response = await axiosClient.post<boolean>("/auth/change-password", {
      currentPassword,
      newPassword,
      confirmNewPassword,
    });
    return response.data;
  },

  // POST /auth/me/avatar
  updateAvatar: async (avatarFile: File): Promise<{ avatarUrl: string }> => {
    const formData = new FormData();
    formData.append("file", avatarFile);
    const response = await axiosClient.post<{ avatarUrl: string }>(
      "/auth/me/avatar",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      },
    );
    return response.data;
  },
};
