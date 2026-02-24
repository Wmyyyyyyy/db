import { reportApi } from "@/api/report";

/**
 * Admin report API compatibility wrapper.
 * Keep legacy import path but delegate to the single reportApi module.
 */
export default {
  getReportList(params) {
    return reportApi.getReports(params);
  },
  getReportDetail(reportId) {
    return reportApi.getReportDetail(reportId);
  },
  handleReport(reportId, data) {
    return reportApi.handleReport(reportId, data);
  },
  getReportStats() {
    return reportApi.getReportStats();
  },
};
