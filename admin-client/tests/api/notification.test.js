import {
  getNotifications,
  getUnreadCount,
  getNotificationSummary,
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

describe("admin notification api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getNotifications should pass params and default signal=null", async () => {
    request.mockResolvedValue({ items: [], total: 0 });

    await getNotifications({ page: 1, page_size: 20 });

    expect(request).toHaveBeenCalledWith({
      url: "/notifications/",
      method: "get",
      params: { page: 1, page_size: 20 },
      signal: null,
    });
  });

  it("getUnreadCount/getNotificationSummary should include signal field", async () => {
    request.mockResolvedValue({ count: 1 });

    await getUnreadCount();
    await getNotificationSummary();

    expect(request).toHaveBeenNthCalledWith(1, {
      url: "/notifications/unread-count/",
      method: "get",
      signal: null,
    });
    expect(request).toHaveBeenNthCalledWith(2, {
      url: "/notifications/summary/",
      method: "get",
      signal: null,
    });
  });

  it("mark/read/delete endpoints should map correctly", async () => {
    request.mockResolvedValue({ success: true });

    await markAsRead(10);
    await markAllAsRead();
    await deleteNotification(10);
    await clearReadNotifications();
    await clearAllNotifications();

    expect(request).toHaveBeenNthCalledWith(1, {
      url: "/notifications/10/mark-as-read/",
      method: "post",
    });
    expect(request).toHaveBeenNthCalledWith(2, {
      url: "/notifications/mark-all-as-read/",
      method: "post",
    });
    expect(request).toHaveBeenNthCalledWith(3, {
      url: "/notifications/10/",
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
