import LoginController from "../script/controllers/LoginController.js";

const LOGIN_URL = "/auth/login";
const SIGNUP_URL = "/auth/signup";
const LOGOUT_URL = "/auth/logout";
const SESSION_URL = "/auth/me";

describe("LoginController", () => {
  let mockFetch;

  beforeEach(() => {
    mockFetch = jest.fn();
  });

  test("throws when no fetch exists", () => {
    const originalFetch = global.fetch;
    delete global.fetch;

    expect(() => new LoginController(null)).toThrow(
      "Fetch API is unavailable in this environment."
    );

    global.fetch = originalFetch;
  });

  test("uses injected fetch", () => {
    const c = new LoginController(mockFetch);
    expect(c.fetch).toBe(mockFetch);
  });

  test("signup: success path", async () => {
    const returned = { id: 1, username: "testuser" };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(returned),
    });

    const controller = new LoginController(mockFetch);
    const result = await controller.signup("john", "strongpwd");

    expect(mockFetch).toHaveBeenCalledWith(SIGNUP_URL, expect.any(Object));
    expect(result.ok).toBe(true);
    expect(result.session).toEqual(returned);
    expect(controller.session).toEqual(returned);
  });

  test("signup: fails on weak password", async () => {
    const controller = new LoginController(mockFetch);
    const result = await controller.signup("john", "123");

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Password must be at least 6 characters.");
  });

  test("signup: authentication server error", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Username taken" }),
    });

    const controller = new LoginController(mockFetch);
    const result = await controller.signup("john", "123456");

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Username taken");
  });

  test("login: success path", async () => {
    const returned = { id: 1, username: "john" };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(returned),
    });

    const controller = new LoginController(mockFetch);
    const result = await controller.login("john", "mypassword");

    expect(mockFetch).toHaveBeenCalledWith(LOGIN_URL, expect.any(Object));
    expect(result.ok).toBe(true);
    expect(result.session).toEqual(returned);
  });

  test("login: validation fails with empty fields", async () => {
    const controller = new LoginController(mockFetch);

    const r1 = await controller.login("", "");
    expect(r1.ok).toBe(false);
    expect(r1.error).toBe("Please enter a username and password.");
  });

  test("login: authentication server returns non-OK", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Invalid credentials" }),
    });

    const controller = new LoginController(mockFetch);
    const result = await controller.login("john", "wrong");

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Invalid credentials");
    expect(controller.session).toBe(null);
  });

  test("logout: success", async () => {
    mockFetch.mockResolvedValue({ ok: true });

    const controller = new LoginController(mockFetch);
    controller.session = { id: 1 };

    const res = await controller.logout();

    expect(mockFetch).toHaveBeenCalledWith(LOGOUT_URL, {
      method: "POST",
      credentials: "include",
    });

    expect(res.ok).toBe(true);
    expect(controller.session).toBe(null);
  });

  test("logout: fetch throws error", async () => {
    mockFetch.mockRejectedValue(new Error("Network down"));

    const controller = new LoginController(mockFetch);
    const res = await controller.logout();

    expect(res.ok).toBe(false);
    expect(res.error).toBe("Network down");
  });

  test("fetchSession: success", async () => {
    const session = { id: 10, username: "john" };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(session),
    });

    const controller = new LoginController(mockFetch);
    const result = await controller.fetchSession();

    expect(mockFetch).toHaveBeenCalledWith(SESSION_URL, {
      credentials: "include",
    });

    expect(result.ok).toBe(true);
    expect(result.session).toEqual(session);
    expect(controller.session).toEqual(session);
  });

  test("fetchSession: non-OK status", async () => {
    mockFetch.mockResolvedValue({ ok: false });

    const controller = new LoginController(mockFetch);
    const result = await controller.fetchSession();

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Unable to verify session.");
    expect(controller.session).toBe(null);
  });

  test("fetchSession: fetch throws error", async () => {
    mockFetch.mockRejectedValue(new Error("Timeout"));

    const controller = new LoginController(mockFetch);
    const result = await controller.fetchSession();

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Unable to verify session.");
  });

  test("_normalizeCredentials: object form", () => {
    const controller = new LoginController(mockFetch);

    const result = controller._normalizeCredentials({
      username: " John ",
      password: " 123456 ",
    });

    expect(result).toEqual({ username: "John", password: "123456" });
  });

  test("_normalizeCredentials: string form", () => {
    const controller = new LoginController(mockFetch);

    const result = controller._normalizeCredentials("John", "pwd");

    expect(result).toEqual({ username: "John", password: "pwd" });
  });

  test("_validateCredentials rules", () => {
    const controller = new LoginController(mockFetch);

    expect(
      controller._validateCredentials({ username: "", password: "" }, "login")
    ).toBe("Please enter a username and password.");

    expect(
      controller._validateCredentials({ username: "a", password: "123" }, "signup")
    ).toBe("Password must be at least 6 characters.");

    expect(
      controller._validateCredentials({ username: "a", password: "123456" }, "signup")
    ).toBe("");
  });

  test("_fail sets error + clears session", () => {
    const controller = new LoginController(mockFetch);
    controller.session = { id: 1 };

    const res = controller._fail("Error!");

    expect(res.ok).toBe(false);
    expect(res.error).toBe("Error!");
    expect(controller.session).toBe(null);
    expect(controller.lastError).toBe("Error!");
  });
});