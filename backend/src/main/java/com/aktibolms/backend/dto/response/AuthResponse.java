package com.aktibolms.backend.dto.response;

public class AuthResponse {
    private String accessToken;
    private String tokenType = "Bearer";
    private Object user;

    public AuthResponse(String accessToken, Object user) {
        this.accessToken = accessToken;
        this.user = user;
    }

    public String getAccessToken() { return accessToken; }
    public String getTokenType() { return tokenType; }
    public Object getUser() { return user; }
}
