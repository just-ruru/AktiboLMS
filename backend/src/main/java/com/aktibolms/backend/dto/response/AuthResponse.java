package com.aktibolms.backend.dto.response;

public class AuthResponse {
    private String accessToken;
    private String tokenType = "Bearer";
    private String role;
    private Object user;

    public AuthResponse(String accessToken, String role, Object user) {
        this.accessToken = accessToken;
        this.role = role;
        this.user = user;
    }

    public String getAccessToken() { return accessToken; }
    public String getTokenType() { return tokenType; }
    public String getRole() { return role; }
    public Object getUser() { return user; }
}
