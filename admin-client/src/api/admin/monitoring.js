import request from "@/utils/request";

let inflightSnapshot = null;

export default {
  getSnapshot({ force = false } = {}) {
    if (!force && inflightSnapshot) {
      return inflightSnapshot;
    }

    inflightSnapshot = request({
      url: "realtime/monitoring/snapshot/",
      method: "get",
    }).finally(() => {
      inflightSnapshot = null;
    });

    return inflightSnapshot;
  },
};
