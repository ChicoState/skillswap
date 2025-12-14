import UserController from "../script/controllers/UserController.js";

const PROFILE_URL = "/api/account";

describe("UserController", () => {
  let mockFetch;

  beforeEach(() => {
    mockFetch = jest.fn();
  });

  test("throws when no fetch is available", () => {
    const originalFetch = global.fetch;
    delete global.fetch;

    expect(() => new UserController(null)).toThrow(
      "Fetch API is unavailable in this environment."
    );

    global.fetch = originalFetch;
  });

  test("uses injected fetch implementation", () => {
    const controller = new UserController(mockFetch);
    expect(controller.fetch).toBe(mockFetch);
  });

  test("fetchProfile: successful response", async () => {
    const profileData = { name: "John" };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(profileData),
    });

    const controller = new UserController(mockFetch);
    const result = await controller.fetchProfile();

    expect(mockFetch).toHaveBeenCalledWith(PROFILE_URL, {
      credentials: "include",
    });
    expect(result).toEqual({
      ok: true,
      profile: profileData,
      error: "",
    });
    expect(controller.profile).toEqual(profileData);
  });

  test("fetchProfile: non-200 response returns fail object", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve(null),
    });

    const controller = new UserController(mockFetch);
    const result = await controller.fetchProfile();

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Failed to load profile.");
  });

  test("fetchProfile: fetch throws error", async () => {
    mockFetch.mockRejectedValue(new Error("Network error"));

    const controller = new UserController(mockFetch);
    const result = await controller.fetchProfile();

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Failed to load profile.");
  });

  test("updateProfile: successful update", async () => {
    const updatedProfile = { displayName: "John", skills: [] };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(updatedProfile),
    });

    const controller = new UserController(mockFetch);

    const result = await controller.updateProfile({
      displayName: "John",
    });

    expect(mockFetch).toHaveBeenCalledWith(PROFILE_URL, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        displayName: "John",
        bio: "",
        skills: [],
        profileImage: "",
      }),
    });

    expect(result.ok).toBe(true);
    expect(result.profile).toEqual(updatedProfile);
  });

  test("updateProfile: validation fails (empty displayName)", async () => {
    const controller = new UserController(mockFetch);

    const result = await controller.updateProfile({
      displayName: "",
    });

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Display name cannot be empty.");
  });

  test("updateProfile: server fails", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: "Invalid bio" }),
    });

    const controller = new UserController(mockFetch);

    const result = await controller.updateProfile({
      displayName: "Bob",
    });

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Invalid bio");
  });

  test("updateProfile: fetch throws", async () => {
    mockFetch.mockRejectedValue(new Error("Network error"));

    const controller = new UserController(mockFetch);

    const result = await controller.updateProfile({
      displayName: "Bob",
    });

    expect(result.ok).toBe(false);
    expect(result.error).toBe("Failed to update profile.");
  });

  test("_normalizePayload trims and limits fields", () => {
    const controller = new UserController(mockFetch);

    const normalized = controller._normalizePayload({
      displayName: "   Bob   ",
      bio: "hello world   ",
      skills: ["  JS  ", "JS", "C++", "Vue"],
      profileImage: " img.png ",
    });

    expect(normalized.ok).toBe(true);

    expect(normalized.payload.displayName).toBe("Bob");
    expect(normalized.payload.bio).toBe("hello world");
    expect(normalized.payload.skills).toEqual(["JS", "C++", "Vue"]);
    expect(normalized.payload.profileImage).toBe("img.png");
  });

  test("getError returns last error", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: () => Promise.resolve(null),
    });

    const controller = new UserController(mockFetch);
    await controller.fetchProfile();
    expect(controller.getError()).toBe("Failed to load profile.");
  });
});