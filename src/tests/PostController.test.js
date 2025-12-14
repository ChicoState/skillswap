import PostController from "../script/controllers/PostController.js";
import Post from "../script/objects/Post.js";

jest.mock("../script/objects/Post.js", () => ({
  fromDto: jest.fn((dto) => ({ ...dto, _mapped: true })),
}));

const NOTES_ENDPOINT = "/notes";

describe("PostController", () => {
  let mockFetch;

  beforeEach(() => {
    mockFetch = jest.fn();
    Post.fromDto.mockClear();
  });

  test("throws when no fetch exists", () => {
    const originalFetch = global.fetch;
    delete global.fetch;

    expect(() => new PostController(null)).toThrow(
      "Fetch API is unavailable in this environment."
    );

    global.fetch = originalFetch;
  });

  test("uses injected fetch", () => {
    const c = new PostController(mockFetch);
    expect(c.fetch).toBe(mockFetch);
  });

  test("LoadPosts: loads posts successfully with query params", async () => {
    const samplePosts = [{ id: 1 }, { id: 2 }];

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(samplePosts),
    });

    const controller = new PostController(mockFetch);

    const posts = await controller.LoadPosts({
      query: "react",
      title: "hooks",
      difficulty: "medium",
      tags: ["tag1", "tag2"],
      limit: 12,
      offset: 0,
    });

    const expectedQS =
      "?q=react&title=hooks&difficulty=medium&tags=tag1%2Ctag2&limit=12";

    expect(mockFetch).toHaveBeenCalledWith(
      `${NOTES_ENDPOINT}${expectedQS}`,
      { credentials: "include" }
    );

    expect(posts.length).toBe(2);
    expect(Post.fromDto).toHaveBeenCalledTimes(2);
    expect(controller.posts.length).toBe(2);
    expect(controller.postIndex).toBe(0);
    expect(controller.hasMore).toBe(true);
  });

  test("LoadPosts: appends posts when append = true", async () => {
    mockFetch
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([{ id: 1 }]),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([{ id: 2 }]),
      });

    const controller = new PostController(mockFetch);

    await controller.LoadPosts({});
    expect(controller.posts.length).toBe(1);

    await controller.LoadPosts({ append: true });
    expect(controller.posts.length).toBe(2);
  });

  test("LoadPosts: throws on non-OK response", async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 500 });

    const controller = new PostController(mockFetch);

    await expect(controller.LoadPosts()).rejects.toThrow(
      "Failed to load posts (500)"
    );
  });

  test("CreatePost: creates post successfully", async () => {
    const input = {
      title: "Post Title",
      offeredSkills: "SkillA",
      desiredSkills: "SkillB",
      description: "Hello world",
      tags: ["tag"],
    };

    const returned = { id: 100, ...input };

    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(returned),
    });

    const controller = new PostController(mockFetch);

    const result = await controller.CreatePost(input);

    expect(mockFetch).toHaveBeenCalledWith(NOTES_ENDPOINT, expect.any(Object));
    expect(Post.fromDto).toHaveBeenCalled();
    expect(result.id).toBe(100);
    expect(controller.posts[0].id).toBe(100);
  });

  test("CreatePost: throws validation error", async () => {
    const controller = new PostController(mockFetch);

    await expect(
      controller.CreatePost({
        title: "   ",
        offeredSkills: "SkillA",
        desiredSkills: "SkillB",
        description: "test",
      })
    ).rejects.toThrow(`Field "title" is required.`);
  });

  test("CreatePost: throws on server error", async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 400 });

    const controller = new PostController(mockFetch);

    await expect(
      controller.CreatePost({
        title: "My Post",
        offeredSkills: "A",
        desiredSkills: "B",
        description: "C",
      })
    ).rejects.toThrow("Failed to create post (400)");
  });

  test("DeletePost: deletes post successfully", async () => {
    mockFetch.mockResolvedValue({ ok: true });

    const controller = new PostController(mockFetch);
    controller.posts = [{ id: 1 }, { id: "2" }, { id: 3 }];

    const result = await controller.DeletePost(2);

    expect(result).toBe(true);
    expect(controller.posts.find((p) => p.id === "2")).toBeUndefined();
  });

  test("DeletePost: throws if no id", async () => {
    const controller = new PostController(mockFetch);
    await expect(controller.DeletePost()).rejects.toThrow(
      "DeletePost requires an id."
    );
  });

  test("DeletePost: throws on server error", async () => {
    mockFetch.mockResolvedValue({ ok: false, status: 404 });

    const controller = new PostController(mockFetch);

    await expect(controller.DeletePost(999)).rejects.toThrow(
      "Failed to delete post (404)"
    );
  });

  test("pagination: GetNextPosts cycles pages", () => {
    const controller = new PostController(mockFetch);
    controller.pageSize = 2;
    controller.posts = [{ id: 1 }, { id: 2 }, { id: 3 }];

    let page1 = controller.GetCurrentPosts();
    expect(page1.map((p) => p.id)).toEqual([1, 2]);

    let next = controller.GetNextPosts();
    expect(next.map((p) => p.id)).toEqual([3]);

    let cycle = controller.GetNextPosts();
    expect(cycle.map((p) => p.id)).toEqual([1, 2]);
  });

  test("pagination: GetPreviousPosts cycles backwards", () => {
    const controller = new PostController(mockFetch);
    controller.pageSize = 2;
    controller.posts = [{ id: 1 }, { id: 2 }, { id: 3 }];

    controller.postIndex = 0;
    const prev = controller.GetPreviousPosts();
    expect(prev.map((p) => p.id)).toEqual([3]);
  });

  test("_normalizePayload handles string input", () => {
    const controller = new PostController(mockFetch);

    const p = controller._normalizePayload("My Title");

    expect(p).toEqual({
      title: "My Title",
      offeredSkills: "",
      desiredSkills: "",
      description: "",
      tags: [],
    });
  });

  test("_normalizePayload handles object input", () => {
    const controller = new PostController(mockFetch);

    const p = controller._normalizePayload({
      title: "A",
      tags: "solo",
      difficulty: "hard",
    });

    expect(p.tags).toEqual(["solo"]);
    expect(p.difficulty).toBe("hard");
  });
});