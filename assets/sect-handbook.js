// Shared public command handbook V13.26.1.
const CULTIVATION_HANDBOOK_PAGES=[
  {
    "title": "TU LUYỆN & NHÂN VẬT",
    "groups": [
      {
        "title": "NHẬP MÔN",
        "rows": [
          [
            "tuluyen",
            "Vào sân (không cần #)"
          ],
          [
            "#thongtin",
            "Thông tin nhân vật"
          ],
          [
            "#lt",
            "Xem Linh Thạch hiện có"
          ],
          [
            "xemtoi",
            "Tìm vị trí nhân vật"
          ],
          [
            "kiem tu / tien tu",
            "Đổi hệ Kiếm / Tiên"
          ],
          [
            "ma tu / yeu tu",
            "Đổi hệ Ma / Yêu"
          ],
          [
            "#diemdanh",
            "Điểm danh hằng ngày"
          ]
        ]
      },
      {
        "title": "NHIỆM VỤ · KHO ĐỒ",
        "rows": [
          [
            "#homdo",
            "Xem kho đồ"
          ],
          [
            "#nhiemvu",
            "Nhiệm vụ ngày"
          ],
          [
            "#nhiemvu tuan",
            "Nhiệm vụ tuần"
          ],
          [
            "#phangiai",
            "Xem trước phân giải"
          ],
          [
            "#phangiai xacnhan",
            "Xác nhận phân giải"
          ],
          [
            "#camnang",
            "Mở cẩm nang 20 giây"
          ]
        ]
      }
    ],
    "note": "Vào sân trước khi dùng các lệnh cá nhân · Điểm danh cần tài khoản thật"
  },
  {
    "title": "TRANG BỊ & CƯỜNG HÓA",
    "groups": [
      {
        "title": "PHÁP BẢO · TRẬN PHÁP",
        "rows": [
          [
            "#phapbao",
            "Xem pháp bảo"
          ],
          [
            "#nangphapbao [max]",
            "Nâng pháp bảo"
          ],
          [
            "#tranphap",
            "Xem trận pháp"
          ],
          [
            "#nangtranphap [max]",
            "Nâng trận pháp"
          ],
          [
            "#doido lam / #doidoi hiem",
            "Đổi rương Lam / Tím"
          ],
          [
            "#doido vang / #doido do",
            "Đổi rương Vàng / Đỏ"
          ]
        ]
      },
      {
        "title": "LINH SỦNG · THẦN BINH",
        "rows": [
          [
            "#linhsung",
            "Xem linh sủng"
          ],
          [
            "#nanglinhsung [max]",
            "Nâng sao / tối đa"
          ],
          [
            "#danhsachlinhsung",
            "Xem 6 linh sủng"
          ],
          [
            "#mosung2 … #mosung6",
            "Mở khóa, tự trang bị"
          ],
          [
            "#sung1 … #sung6",
            "Trang bị linh sủng"
          ],
          [
            "#ren",
            "Vào Thần Binh Các"
          ]
        ]
      }
    ],
    "note": "Nâng cấp bằng Linh Thạch · Rương Lam 60, Tím 180, Vàng 540, Đỏ 1620 LT"
  },
  {
    "title": "HÀO QUANG & DANH HIỆU",
    "groups": [
      {
        "title": "LÔI ĐIỆN · TINH LINH",
        "rows": [
          [
            "#haoquang",
            "Xem cấp và chỉ số"
          ],
          [
            "#nanghaoquang",
            "Nâng một cấp"
          ],
          [
            "#nanghaoquang max",
            "Nâng tối đa đủ Linh Thạch"
          ],
          [
            "#tophaoquang",
            "Top 5 hào quang"
          ],
          [
            "#batquang / #tatquang",
            "Hiện / ẩn, giữ chỉ số"
          ],["#tinhlinh","Nhận 500 LT / xem cấp"],["#nangtinhlinh [max]","Nâng cấp bằng Linh Thạch"]
        ]
      },
      {
        "title": "VINH DANH · PHIÊN LIVE",
        "rows": [
          [
            "#vinhdanhphien",
            "Điểm thành tích phiên LIVE"
          ],
          [
            "#vinhdanh",
            "Xem vinh danh PvP"
          ],
          [
            "#thongtin",
            "Xem danh hiệu và chỉ số"
          ]
        ]
      }
    ],
    "note": "#xemtinhlinh · #battinhlinh / #tattinhlinh: xem / hiện / ẩn. Top quà chỉ thống kê xu, không thưởng danh hiệu hoặc Công/HP theo Top"
  },
  {
    "title": "BOSS & SỰ KIỆN",
    "groups": [
      {
        "title": "HOẠT ĐỘNG",
        "rows": [
          [
            "#boss",
            "Đăng ký Boss / chọn Boss Ma Uyên"
          ],
          [
            "#pk",
            "Đăng ký Luận Võ"
          ],
          [
            "#loandau / #sinhton",
            "Đăng ký Sinh Tồn"
          ],
          [
            "tien / ma",
            "Chọn phe Tiên Ma"
          ],
          [
            "#linhthu",
            "Góp sức Linh Thụ"
          ],
          [
            "ruong 1 / ruong 2 / ruong 3",
            "Chọn rương Tầm Bảo"
          ]
        ]
      },
      {
        "title": "TỈ THÍ 1V1 · PVP",
        "rows": [
          [
            "#tithi @Tên",
            "Mời tỉ thí"
          ],
          [
            "#chapnhan",
            "Nhận lời mời"
          ],
          [
            "#tuchoi / #huytithi",
            "Từ chối / hủy lời mời"
          ],
          [
            "#pvp / #topvp",
            "Điểm cá nhân / xếp hạng"
          ],
          [
            "#muapvp",
            "Xem mùa PvP"
          ],
          [
            "#luatpvp",
            "Xem luật tỉ thí"
          ]
        ]
      }
    ],
    "note": "Sự kiện chỉ nhận đăng ký khi mở · Lời mời tỉ thí 30 giây"
  }
,
 {title:'LỤC ĐẠI LINH TRANG',groups:[
 {title:'TĂNG SỨC MẠNH',rows:[['#ngocboi','Công và HP'],['#linhgioi','Bạo kích và ST bạo'],['#hothanphu','Thủ và giảm sát thương']]},
 {title:'TU LUYỆN & HỘ MỆNH',rows:[['#thienthu','Tu vi mới +2% mỗi sao'],['#linhhon','HP và hiệu quả hồi Linh Sủng'],['#thienmenh','Công, HP, né, tốc đánh']]}],note:'#linhtrang: xem 6 món · Thêm max sau lệnh để nâng tối đa trong khả năng · 0–10★ · Dùng Linh Thạch · Nâng ngoài sự kiện.'}
,
 {title:'TIÊN DUYÊN ĐẠO LỮ',groups:[
 {title:'KẾT DUYÊN',rows:[['#ketduyen @tên','Mời đạo lữ'],['#dongyduyen / #tuchoiduyen','Đồng ý / từ chối'],['#daolu','Xem cấp, quyền lợi, nhiệm vụ']]},
 {title:'SONG TU & THƯỞNG',rows:[['#songtu','Cả hai tham gia khi sân mở'],['#topdaolu','Xếp hạng tuần'],['#giaiduyen xacnhan','Xác nhận giải duyên']]}],note:'Tu vi và Linh Thạch cộng theo cấp · Công/HP khi cả hai có mặt · Rương theo cấp, tối đa 3 đợt/ngày mặc định.'}
];
