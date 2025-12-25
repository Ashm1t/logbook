import client from "./client";

export interface AuthResponse {
    accessToken: string;
    expiresIn: number;
    refreshToken: string;
}

export const loginUser = async (email: string, password: string): Promise<AuthResponse> => {
    const res = await client.post<AuthResponse>("/login", { email, password });
    return res.data;
};

export const registerUser = async (email: string, password: string): Promise<void> => {
    await client.post("/register", { email, password });
};
