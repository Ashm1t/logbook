import React, { useState } from 'react';
import { registerUser } from '../api/auth';
import { useNavigate, Link } from 'react-router-dom';

export default function RegisterPage() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        try {
            await registerUser(email, password);
            alert("Registration successful! Please login.");
            navigate('/login');
        } catch (err: any) {
            setError("Registration failed.");
        }
    };

    return (
        <div style={{ padding: "2rem", maxWidth: "400px", margin: "0 auto" }}>
            <h2>Register</h2>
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
                <button type="submit" style={{ padding: "0.5rem", backgroundColor: "#28a745", color: "white", border: "none" }}>
                    Register
                </button>
            </form>
            <p>Already have an account? <Link to="/login">Login</Link></p>
        </div>
    );
}
