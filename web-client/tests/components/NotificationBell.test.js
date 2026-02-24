import { mount, flushPromises } from "@vue/test-utils";
import NotificationBell from "@/components/common/NotificationBell.vue";
import websocket from "@/utils/websocket";
import { getUnreadCount } from "@/api/notification";

vi.mock("vue-router", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

vi.mock("@/stores/auth", () => ({
  useAuthStore: () => ({
    token: "mock-user-token",
    user: { id: 1, username: "tester" },
  }),
}));

vi.mock("@/api/notification", () => ({
  getNotifications: vi.fn().mockResolvedValue({
    items: [],
    total: 0,
    unread_count: 0,
  }),
  getUnreadCount: vi.fn().mockResolvedValue({
    count: 3,
  }),
  markAsRead: vi.fn(),
  markAllAsRead: vi.fn(),
  batchMarkAsRead: vi.fn(),
  deleteNotification: vi.fn(),
  batchDeleteNotifications: vi.fn(),
  clearAllNotifications: vi.fn(),
}));

vi.mock("@/utils/response", () => ({
  isSuccess: vi.fn(() => true),
  getData: vi.fn((v) => v),
  getErrorMessage: vi.fn(() => "error"),
}));

vi.mock("@/utils/websocket", () => ({
  default: {
    connect: vi.fn(() => true),
    disconnect: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    send: vi.fn(),
    isConnected: vi.fn(() => true),
  },
}));

describe("Web NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("mount should load unread count", async () => {
    const wrapper = mount(NotificationBell, {
      global: {
        stubs: {
          VirtualScroll: true,
        },
      },
    });

    await flushPromises();

    expect(getUnreadCount).toHaveBeenCalled();

    wrapper.unmount();
  });

  it("mount/unmount should register and cleanup websocket listeners", async () => {
    const wrapper = mount(NotificationBell, {
      global: {
        stubs: {
          VirtualScroll: true,
        },
      },
    });

    await flushPromises();

    expect(websocket.connect).toHaveBeenCalledWith(
      "mock-user-token",
      "notifications",
    );
    expect(websocket.on).toHaveBeenCalled();

    wrapper.unmount();

    expect(websocket.off).toHaveBeenCalled();
  });
});
