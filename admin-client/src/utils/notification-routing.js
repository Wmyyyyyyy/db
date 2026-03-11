export function resolveAdminNotificationTarget(notification) {
  if (!notification) {
    return null;
  }

  if (notification.type === "moderation") {
    if (notification.content_type === "blog") {
      return "/content/blogs";
    }
    if (notification.content_type === "comment") {
      return "/content/comments";
    }
    return "/sensitive-words";
  }

  switch (notification.notification_type) {
    case "audit":
      return "/content/blogs";
    case "system":
      return "/monitoring";
    case "comment":
    case "reply":
      return "/content/comments";
    case "like":
    case "subscribe":
      return "/content/blogs";
    case "follow":
      return "/users/list";
    default:
      break;
  }

  const link = notification.link;
  if (!link || typeof link !== "string") {
    return null;
  }

  if (/^https?:\/\//i.test(link)) {
    return link;
  }
  if (link.startsWith("/content/")) {
    return link;
  }
  if (link.startsWith("/blog/")) {
    return "/content/blogs";
  }
  if (link.startsWith("/dynamics/")) {
    return "/reports";
  }
  if (link.startsWith("/user/")) {
    return "/users/list";
  }

  return null;
}
