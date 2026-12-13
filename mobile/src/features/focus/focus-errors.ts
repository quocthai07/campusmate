type Problem = { code?: unknown; errors?: Record<string, unknown> } | null | undefined;

const durationText = { out_of_range: 'Nhập thời lượng từ 5 đến 120 phút.' };
const pointsText = { out_of_range: 'Nhập số điểm từ 1 đến 100.' };

const fieldText: Record<string, Record<string, string>> = {
  focusMinutes: durationText,
  minutes: durationText,
  pointsPerSession: pointsText,
  points: pointsText,
  endedAt: { too_short: 'Phiên chưa chạy hết thời lượng nên không được tính điểm.' },
  id: { required: 'Thiếu mã phiên. Vui lòng bắt đầu phiên mới.' },
  name: { required: 'Vui lòng nhập tên phần thưởng.', too_long: 'Tên phần thưởng tối đa 200 ký tự.' },
  requiredPoints: { out_of_range: 'Số điểm cần đạt phải lớn hơn 0.' },
};

const genericText: Record<string, string> = {
  required: 'Vui lòng nhập thông tin này.',
  too_long: 'Thông tin vượt quá độ dài cho phép.',
  too_short: 'Giá trị chưa đủ yêu cầu.',
  out_of_range: 'Giá trị nằm ngoài khoảng cho phép.',
};

const codeText: Record<string, string> = {
  not_enough_points: 'Chưa đủ điểm để tự thưởng mốc này.',
  reward_already_claimed: 'Mốc đã tự thưởng nên không đổi được số điểm cần đạt.',
  reward_not_found: 'Mốc quà không còn tồn tại. Kéo xuống để tải lại.',
};

export function focusProblem(body: Problem) {
  const fields: Record<string, string[]> = {};
  for (const [key, values] of Object.entries(body?.errors ?? {})) {
    fields[key] = (Array.isArray(values) ? values : [values]).map(value => {
      const text = String(value);
      return fieldText[key]?.[text] ?? genericText[text] ?? text;
    });
  }
  const code = typeof body?.code === 'string' ? body.code : undefined;
  const message = (code && codeText[code]) || Object.values(fields).flat().join(' ') || undefined;
  return { fields, message };
}
