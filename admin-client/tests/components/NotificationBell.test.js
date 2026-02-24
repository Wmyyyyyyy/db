import { mount, flushPromises } from "@vue/test-utils";
import NotificationBell from "@/components/notification/NotificationBell.vue";
import websocket from "@/utils/websocket";
import { getNotificationSummary } from "@/api/notification";

vi.mock("vue-router", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

vi.mock("@/stores/admin", () => ({
  useAdminStore: () => ({
    token: "mock-admin-token",
    authMode: "token",
  }),
}));

vi.mock("@/api/notification", () => ({
  getNotifications: vi.fn().mockResolvedValue({
    items: [],
    total: 0,
    unread_count: 0,
  }),
  getNotificationSummary: vi.fn().mockResolvedValue({
    total_unread: 2,
    type_summary: {},
    recent_count: 0,
    recent_notifications: [],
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

describe("Admin NotificationBell", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("mount should load unread summary", async () => {
    const wrapper = mount(NotificationBell, {
      global: {
        stubs: {
          VirtualScroll: true,
        },
      },
    });

    await flushPromises();

    expect(getNotificationSummary).toHaveBeenCalled();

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
      "mock-admin-token",
      "notifications",
    );
    expect(websocket.on).toHaveBeenCalled();

    wrapper.unmount();

    expect(websocket.off).toHaveBeenCalled();
  });
});
