package jwtutil

import "testing"

func TestGenerateAndParseTokenPair(t *testing.T) {
	secret := "test-secret-123456"
	pair, err := GeneratePair(secret, 42, "user")
	if err != nil {
		t.Fatalf("GeneratePair failed: %v", err)
	}
	if pair.AccessToken == "" || pair.RefreshToken == "" {
		t.Fatalf("expected non-empty token pair")
	}

	claims, err := Parse(secret, pair.AccessToken, TokenTypeAccess)
	if err != nil {
		t.Fatalf("Parse access token failed: %v", err)
	}
	if claims.UserID != 42 || claims.Role != "user" {
		t.Fatalf("unexpected claims: %+v", claims)
	}

	if _, err := Parse(secret, pair.RefreshToken, TokenTypeAccess); err == nil {
		t.Fatalf("refresh token should not pass as access token")
	}

	refreshClaims, err := Parse(secret, pair.RefreshToken, TokenTypeRefresh)
	if err != nil || refreshClaims.UserID != 42 {
		t.Fatalf("Parse refresh token failed: %v", err)
	}
}
