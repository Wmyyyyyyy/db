import {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearReadNotifications,
  clearAllNotifications,
} from "@/api/notification";

vi.mock("@/utils/request", () => ({
  default: vi.fn(),
}));

import request from "@/utils/request";

describe("web notification api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getNotifications should not include signal by default", async () => {
    request.mockResolvedValue({ items: [], total: 0 });

    await getNotifications({ page: 1, page_size: 20 });

    expect(request).toHaveBeenCalledWith({
      url: "/notifications/",
      method: "get",
      params: { page: 1, page_size: 20 },
    });
  });

  it("getNotifications/getUnreadCount should include signal when provided", async () => {
    const signal = { aborted: false };
    request.mockResolvedValue({ items: [], total: 0 });

    await getNotifications({ page: 1 }, signal);
    await getUnreadCount(signal);

    expect(request).toHaveBeenNthCalledWith(1, {
      url: "/notifications/",
      method: "get",
      params: { page: 1 },
      signal,
    });
    expect(request).toHaveBeenNthCalledWith(2, {
      url: "/notifications/unread-count/",
      method: "get",
      signal,
    });
  });

  it("mutation endpoints should map correctly", async () => {
    request.mockResolvedValue({ success: true });

    await markAsRead(7);
    await markAllAsRead();
    await deleteNotification(7);
    await clearReadNotifications();
    await clearAllNotifications();

    expect(request).toHaveBeenNthCalledWith(1, {
      url: "/notifications/7/mark-as-read/",
      method: "post",
    });
    expect(request).toHaveBeenNthCalledWith(2, {
      url: "/notifications/mark-all-as-read/",
      method: "post",
    });
    expect(request).toHaveBeenNthCalledWith(3, {
      url: "/notifications/7/",
      method: "delete",
    });
    expect(request).toHaveBeenNthCalledWith(4, {
      url: "/notifications/clear-read/",
      method: "delete",
    });
    expect(request).toHaveBeenNthCalledWith(5, {
      url: "/notifications/clear-all/",
      method: "delete",
    });
  });
});
