import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { loginUser } from '../api/auth';
import { useNavigate, Link } from 'react-router-dom';

export default function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        try {
            const data = await loginUser(email, password);
            login(data.accessToken);
            navigate('/templates');
        } catch (err: any) {
            setError("Login failed. Check credentials.");
        }
    };

    return (
        <div style={{ padding: "2rem", maxWidth: "400px", margin: "0 auto" }}>
            <h2>Login</h2>
            {error && <p style={{ color: "red" }}>{error}</p>}
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <input
                    type="email" placeholder="Email" required
                    value={email} onChange={e => setEmail(e.target.value)}
                    style={{ padding: "0.5rem" }}
                />
                <input
                    type="password" placeholder="Password" required
                    value={password} onChange={e => setPassword(e.target.value)}
                    style={{ padding: "0.5rem" }}
                />
                <button type="submit" style={{ padding: "0.5rem", backgroundColor: "#007bff", color: "white", border: "none" }}>
                    Login
                </button>
            </form>
            <p>Don't have an account? <Link to="/register">Register</Link></p>
        </div>
    );
}
