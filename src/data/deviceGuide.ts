import type { L10n } from '../types';

/**
 * Plain-language introduction for every device, written for newcomers to hospital IT.
 * `about`: what the thing is and what it is used for day to day.
 * `net`:   its job on the network and why a defender cares about it.
 */
export interface DeviceGuide {
  about: L10n;
  net: L10n;
}

const g = (aboutZh: string, aboutEn: string, netZh: string, netEn: string): DeviceGuide => ({
  about: { zh: aboutZh, en: aboutEn },
  net: { zh: netZh, en: netEn },
});

export const DEVICE_GUIDE: Record<string, DeviceGuide> = {
  // ───────────── Outside ─────────────
  INTERNET: g(
    '医院以外的整个公共网络。患者在家打开医院官网预约挂号、医院访问云服务和厂商升级服务器、员工收发外部邮件，都要经过互联网。',
    'Everything outside the hospital. Patients booking appointments from home, cloud services, vendor update servers and external e-mail all travel across the Internet.',
    '对医院来说互联网是“不可信区域”。所有进出流量都必须先经过边界路由器和防火墙，攻击者也通常从这里发起攻击。',
    'To the hospital the Internet is an untrusted zone. Every packet in or out must pass the edge router and firewall — and this is where most attacks start.',
  ),
  ATTACKER: g(
    '攻击者租用的一台境外服务器，叫做 C2（命令与控制）服务器。中了勒索软件的电脑会主动连回这台服务器，接收“下一步做什么”的指令。',
    'A server rented by the attackers, called a C2 (command-and-control) server. Infected computers “phone home” to it to receive their next instructions.',
    '发现内网主机在连 C2 地址，是确认入侵的关键证据。在防火墙上封锁这个地址，就能切断攻击者对已感染电脑的遥控。',
    'Spotting an internal host talking to a C2 address is strong evidence of compromise. Blocking that address on the firewall cuts the attacker’s remote control.',
  ),

  // ───────────── B1 Data center ─────────────
  'RTR-EDGE': g(
    '医院网络的“大门口”，一头接运营商的专线，一头接医院内部。它负责决定数据包往哪里走，是医院和外部世界之间的第一站。',
    'The hospital network’s front door: one side connects to the ISP circuit, the other to the inside. It decides where packets go and is the first hop between the hospital and the outside world.',
    '它保存默认路由，把所有去往外网的流量送出去。路由器一旦宕机或被篡改，整个医院就会断网，或者流量被引到错误的地方。',
    'It holds the default route that sends all outbound traffic upstream. If it fails or is tampered with, the whole hospital loses the Internet or traffic is misrouted.',
  ),
  'FW-EDGE': g(
    '医院网络的“保安”。它按照规则检查每一个进出的连接：允许的放行，不允许的拦截。还负责把内网地址转换成公网地址（NAT）。',
    'The hospital’s security guard. It checks every connection against rules — allowed traffic passes, everything else is dropped — and translates private addresses to public ones (NAT).',
    '它把网络分成内网、DMZ（对外服务区）和外网三个区域。出站规则写得太宽松，中毒电脑连 C2 就不会被拦住。',
    'It splits the network into inside, DMZ and outside. If outbound rules are too loose, an infected PC can reach its C2 server unhindered.',
  ),
  'DMZ-WEB': g(
    '医院的官方网站和患者门户。患者可以在上面预约挂号、查看检查报告、缴费。它需要从后台的电子病历系统读取部分数据。',
    'The hospital’s public website and patient portal, where patients book appointments, read test results and pay bills. It pulls some data from the EHR behind it.',
    '因为必须对全世界开放，它放在单独的 DMZ 区。即使网站被攻破，攻击者也只能按防火墙规则访问 EHR 的一个接口，进不了内网。',
    'Because it must face the whole world it lives in a separate DMZ. Even if the site is breached, the firewall only lets it reach one EHR API port — not the internal network.',
  ),
  'CORE-SW1': g(
    '全院网络的“中央枢纽”。各楼层的交换机都连到它，不同科室、不同网段（VLAN）之间的通信都要经它转发。',
    'The hub of the whole hospital network. Every floor switch connects to it, and traffic between departments and network segments (VLANs) is routed through it.',
    '它是在网段之间加访问控制（ACL）的最佳位置，比如阻止护士电脑访问服务器的 SMB 端口。它出故障，全院各科室之间就无法互通。',
    'It is the best place to put access control lists between segments — for example blocking SMB from nurse PCs to servers. If it fails, departments can no longer reach each other.',
  ),
  'WLC-01': g(
    '无线控制器，是全院所有 Wi-Fi 热点（AP）的“大脑”。它统一下发 Wi-Fi 名称和密码策略，调整信号功率和信道，并管理哪些用户能连上。',
    'The wireless LAN controller — the brain behind every Wi-Fi access point. It pushes Wi-Fi names and security settings, tunes power and channels, and decides who may connect.',
    '各楼层的 AP 本身不存配置，全部听它指挥。它还能发现冒充医院 Wi-Fi 的伪造热点（WIPS），是无线安全的控制中心。',
    'The APs hold no configuration of their own; they take orders from it. It also detects fake hospital hotspots (WIPS), making it the control centre for wireless security.',
  ),
  'SRV-AD': g(
    '医院的“身份证中心”。医护人员每天开机输入的工号和密码就在这里核对；它还负责把网址翻译成 IP 地址（DNS），并给每台设备自动分配 IP（DHCP）。',
    'The hospital’s identity centre. Every staff login is checked here; it also translates names to IP addresses (DNS) and hands out IP addresses automatically (DHCP).',
    '几乎所有系统都依赖它：它停了，大家登不上电脑、上不了网。攻击者拿下域控就等于拿到全院的钥匙，所以它是勒索团伙的首要目标。',
    'Almost everything depends on it: if it stops, nobody can log in or browse. An attacker who owns the domain controller holds the keys to the entire hospital — the top ransomware target.',
  ),
  'SRV-EHR': g(
    '电子病历 / 医院信息系统（HIS/EHR）的服务器，是医院最核心的业务系统。医生开医嘱、护士执行和记录、查看检验结果，都在这个系统里完成。',
    'The electronic health record / hospital information system server — the hospital’s most critical application. Doctors write orders, nurses record care and everyone reviews results here.',
    '它通过 HL7 接口接收输液泵、监护仪、检验仪的数据。它一旦停机，医院就只能退回纸质流程，直接影响患者安全。',
    'It receives HL7 data from pumps, monitors and lab analyzers. If it goes down the hospital falls back to paper, which directly affects patient safety.',
  ),
  'SRV-PACS': g(
    '影像归档与通信系统（PACS），专门存放 CT、核磁、X 光等医学影像。医生在任何一台阅片工作站上都能调阅病人以前的片子。',
    'The Picture Archiving and Communication System stores CT, MRI and X-ray images, so any reading workstation can pull up a patient’s current and past studies.',
    '影像设备用 DICOM 协议把图像传给它，单个检查可能有几百 MB，对网络带宽要求很高。影像里包含大量患者隐私。',
    'Imaging devices send studies to it over DICOM; a single exam can be hundreds of megabytes, so it needs plenty of bandwidth. The images contain a lot of patient data.',
  ),
  'SRV-FILE': g(
    '全院的共享文件夹，存放各科室的文档、排班表、规章制度，以及监控摄像头的录像。',
    'The hospital-wide shared drives: department documents, staff rosters, policies and CCTV recordings.',
    '因为很多人都能写入，勒索软件最喜欢加密这里的文件。限制谁能通过 SMB（445 端口）访问它，是阻止勒索扩散的重点。',
    'Because so many people can write to it, ransomware loves to encrypt it. Limiting who can reach it over SMB (port 445) is key to stopping ransomware from spreading.',
  ),
  'SRV-BACKUP': g(
    '备份服务器，每晚自动给重要系统拍“快照”，并另外保留一份离线磁带。数据丢了或被加密了，可以从这里恢复。',
    'The backup server takes nightly snapshots of important systems and keeps an extra offline tape copy, so lost or encrypted data can be restored.',
    '“不可变”指备份写入后在保留期内谁都删不掉、改不了，连管理员也不行。它不加入域、使用独立账号，被勒索后这是恢复业务的最后防线。',
    '“Immutable” means nobody — not even an administrator — can delete or change a backup during its retention period. It is not domain-joined and uses separate credentials: the last line of defence after ransomware.',
  ),
  'SIEM-01': g(
    '安全运营中心（SOC）值班人员使用的监控平台。它把全院防火墙、服务器、电脑、交换机的日志集中到一起，自动分析可疑行为并发出告警。',
    'The monitoring platform used by the Security Operations Center. It collects logs from firewalls, servers, PCs and switches in one place, spots suspicious behaviour and raises alerts.',
    '出了安全事件，调查人员靠它还原“什么时候、哪台机器、做了什么”。所以全院设备的时钟必须统一（NTP），日志时间线才能对得上。',
    'During an incident, investigators use it to rebuild what happened, on which machine and when — which is why every device must keep the same time (NTP).',
  ),

  // ───────────── 1F Lobby / ER ─────────────
  'ACC-SW-1F': g(
    '装在 1F 弱电间机柜里的接入交换机。门诊大厅、挂号窗口、监控摄像头的网线最终都插在它上面。',
    'The access switch in the 1F wiring closet. Network cables from the lobby, registration desks and cameras all end up plugged into it.',
    '它决定每个网口属于哪个网段（VLAN）。大厅墙上的网口谁都能碰到，所以要开启 802.1X 认证，关闭不用的端口，防止陌生设备接入内网。',
    'It decides which network segment (VLAN) each port belongs to. Lobby wall jacks are reachable by anyone, so it should require 802.1X authentication and shut unused ports.',
  ),
  'AP-1F-LOBBY': g(
    '装在门诊大厅天花板上的无线接入点（AP），就是大家常说的“Wi-Fi 热点”。它同时提供员工 Wi-Fi 和访客 Wi-Fi。',
    'The wireless access point on the lobby ceiling — the “Wi-Fi hotspot”. It broadcasts both the staff and the guest Wi-Fi networks.',
    '员工和访客的流量从这里进入网络后会被分到不同网段，访客只能上互联网。它还会顺便扫描周围有没有冒充医院 Wi-Fi 的伪造热点。',
    'Staff and guest traffic is put into different network segments as it enters here; guests get Internet only. It also listens for fake hotspots imitating the hospital Wi-Fi.',
  ),
  'WS-REG-01': g(
    '门诊挂号收费窗口的电脑。工作人员用它给患者建档、挂号、收费，并打印带条码的病历标签。',
    'The PC at the registration and billing desk. Staff use it to register patients, take payments and print barcoded labels.',
    '它在医护网段（VLAN 20），可以访问电子病历系统。多人共用一个账号会让日志里查不出是谁做的操作，是常见的管理问题。',
    'It sits in the clinical segment (VLAN 20) and can reach the EHR. A login shared by many staff makes it impossible to tell from the logs who did what.',
  ),
  'IOT-CAM-01': g(
    '门诊大厅的网络监控摄像头，24 小时录像，录像通过网络保存到文件服务器。',
    'The lobby’s network security camera. It records 24/7 and saves footage to the file server over the network.',
    '摄像头这类物联网设备经常还用着出厂默认密码，也很少更新固件，是攻击者的常见跳板。所以它被单独放在楼宇设施网段，不能访问医疗网络。',
    'Cameras and similar IoT devices often keep factory passwords and rarely get firmware updates, making them a favourite foothold. It is kept in the facilities segment, away from clinical networks.',
  ),
  'IOT-BMS-01': g(
    '楼宇自控系统（BMS）的控制器，负责调节全院的空调、通风和温湿度，包括手术室、机房，以及需要保持负压的隔离病房。',
    'The building management system controller. It runs heating, ventilation and air conditioning for the whole hospital — including operating rooms, the server room and negative-pressure isolation rooms.',
    '它看起来不像 IT 设备，但一旦被控制，可能让机房过热、让隔离病房失去负压。厂商远程维护通道要按需开启，并经过审计。',
    'It doesn’t look like IT, but if compromised it could overheat the server room or break negative pressure in isolation rooms. Vendor remote access should be on-demand and audited.',
  ),
  'GUEST-PHONE': g(
    '一位患者家属的手机，连着医院免费的访客 Wi-Fi，在候诊时刷视频、发消息。',
    'A patient relative’s phone on the free guest Wi-Fi, used for videos and messages while waiting.',
    '访客设备不受医院管理，可能带病毒。访客网络只允许上互联网，客户端之间也互相隔离，碰不到医院的任何内部系统。',
    'Guest devices are unmanaged and may be infected. The guest network allows Internet access only, isolates clients from each other and cannot reach any internal system.',
  ),
  'ROGUE-AP': g(
    '攻击者藏在候诊区背包里的便携路由器。它伪装成和医院员工 Wi-Fi 同名的热点，诱骗医护人员的手机和 PDA 连上来。',
    'A portable router hidden in a backpack in the waiting area. It pretends to be the staff Wi-Fi under the same name and lures staff phones and handhelds to connect.',
    '这叫“邪恶双胞胎”（Evil Twin）攻击：设备连上后会把域账号密码交给攻击者。无线控制器的 WIPS 能发现并压制它。',
    'This is an “Evil Twin” attack: devices that connect hand their domain credentials to the attacker. The WLC’s WIPS can detect and contain it.',
  ),

  // ───────────── 2F Ward ─────────────
  'ACC-SW-2F': g(
    '装在 2F 弱电间的接入交换机，护士站电脑、病房网口和床旁设备的网线都接在它上面。',
    'The access switch in the 2F wiring closet. Nurse-station PCs, ward wall jacks and bedside equipment are cabled to it.',
    '它开启了 DHCP Snooping 和 ARP 检测，防止有人在病区私接设备冒充网关、偷听流量。',
    'It runs DHCP snooping and ARP inspection so nobody can plug in a device on the ward that impersonates the gateway and eavesdrops.',
  ),
  'AP-2F-WARD': g(
    '装在住院病区走廊天花板上的 Wi-Fi 热点，让护士的手持 PDA、无线输液泵在病房里随时在线。',
    'The Wi-Fi access point on the ward corridor ceiling. It keeps nurses’ handhelds and wireless infusion pumps online throughout the ward.',
    '它同时广播员工 Wi-Fi 和医疗物联网 Wi-Fi 两个网络，把两类设备分进不同网段。信号覆盖不好会直接影响床旁扫码给药。',
    'It broadcasts both the staff and the medical-IoT Wi-Fi networks and keeps the two kinds of device in separate segments. Poor coverage directly disrupts bedside medication scanning.',
  ),
  'WS-NURSE-03': g(
    '住院病区护士站的电脑。护士用它查看医生开的医嘱、记录护理情况、查看检验结果，也会用来收发邮件。',
    'The PC at the ward nurse station. Nurses use it to read doctors’ orders, record nursing care, check results — and read e-mail.',
    '能收外部邮件意味着它可能点开钓鱼附件，成为勒索软件的入口。它在医护网段，默认能访问服务器，所以一旦中招就要立刻隔离。',
    'Reading external e-mail means it may open a phishing attachment and become ransomware’s way in. It sits in the clinical segment with access to servers, so it must be isolated quickly if infected.',
  ),
  'MOB-NURSE-LI': g(
    '李护士随身带的手持终端（PDA）。给药前扫描患者腕带和药品条码，系统核对“对的病人、对的药、对的剂量”。',
    'Nurse Li’s handheld. Before giving a drug, the nurse scans the patient’s wristband and the medication barcode, and the system checks right patient, right drug, right dose.',
    '它用护士的域账号连接员工 Wi-Fi。如果没有校验服务器证书，连上伪造热点时就会泄露账号密码。',
    'It joins the staff Wi-Fi with the nurse’s domain account. Without server-certificate validation, connecting to a fake hotspot leaks those credentials.',
  ),
  'IOT-PUMP-01': g(
    '智能输液泵，按设定的速度把药液精确地输进病人体内。内置“药物库”，剂量超出安全范围会报警，防止给错药量。',
    'A smart infusion pump that delivers fluids and drugs at a precise rate. Its built-in drug library raises an alarm if a dose is outside safe limits.',
    '它通过 Wi-Fi 把输液记录用 HL7 发给电子病历。它直接作用于病人身体，被篡改的后果最严重，所以放在严格隔离的医疗物联网网段。',
    'It reports infusions to the EHR over Wi-Fi using HL7. Because it acts directly on the patient, tampering is the most dangerous outcome — so it lives in a tightly isolated medical-IoT segment.',
  ),
  'IOT-MON-01': g(
    '床旁监护仪，实时显示病人的心电图、心率、血氧、血压，数值异常时会报警，并把报警推送到护士站。',
    'The bedside patient monitor. It shows ECG, heart rate, oxygen saturation and blood pressure in real time and pushes alarms to the nurse station.',
    '监护数据通过 HL7 传给电子病历。这类医疗设备经常运行老旧、无法打补丁的系统，只能靠网络隔离来保护。',
    'Its readings flow to the EHR over HL7. Devices like this often run old systems that cannot be patched, so network isolation is their main protection.',
  ),

  // ───────────── 3F Imaging / Lab ─────────────
  'ACC-SW-3F': g(
    '装在 3F 弱电间的接入交换机，连接影像科和检验科的设备。',
    'The access switch in the 3F wiring closet, connecting imaging and lab equipment.',
    'CT 一次检查要传几百 MB 的图像，所以它用万兆上联到核心交换机，并用 QoS 保证实时业务不被大文件挤占。',
    'A single CT exam can be hundreds of megabytes, so it has a 10 Gb uplink to the core and uses QoS so large transfers don’t crowd out real-time traffic.',
  ),
  'AP-3F-LAB': g(
    '装在 3F 走廊天花板上的无线设备。它不给任何人提供上网服务，而是专门“监听”空中的 Wi-Fi 信号。',
    'A wireless unit on the 3F corridor ceiling. It serves no users; instead it listens to the Wi-Fi airwaves full time.',
    '这种工作方式叫 Monitor 模式。它把发现的可疑热点和攻击行为报告给无线控制器，是无线入侵检测（WIPS）的“哨兵”。',
    'This is called monitor mode. It reports suspicious hotspots and wireless attacks to the controller, acting as a sentry for wireless intrusion detection (WIPS).',
  ),
  'WS-RAD-01': g(
    '放射科医生的阅片工作站，配有高分辨率的诊断显示器。医生在这里查看 CT、X 光图像并写诊断报告。',
    'The radiologist’s reading workstation with high-resolution diagnostic monitors. Doctors review CT and X-ray images here and write their reports.',
    '它从 PACS 拉取影像，属于影像网段（VLAN 30），只能访问影像相关的服务器。',
    'It pulls studies from PACS and sits in the imaging segment (VLAN 30), which may only reach imaging-related servers.',
  ),
  'IOT-CT-01': g(
    'CT 扫描仪：病人躺在检查床上进入环形机架，X 射线围绕身体旋转扫描，生成人体内部的断层图像，用来诊断骨折、出血、肿瘤等。',
    'The CT scanner: the patient lies on the table and slides into the ring while X-rays rotate around the body, producing cross-sectional images used to diagnose fractures, bleeding, tumours and more.',
    '扫描完成后用 DICOM 协议把图像发到 PACS。它运行老旧的 Windows 7，而且因为医疗器械认证不能随便打补丁，只能用严格的访问控制把它“关起来”。',
    'After a scan it sends images to PACS over DICOM. It runs old Windows 7 that cannot be freely patched because of medical-device certification, so strict access control has to fence it in.',
  ),
  'IOT-LAB-01': g(
    '检验科的生化分析仪，自动检测血液、尿液样本中的血糖、肝功能、肾功能等几十项指标。',
    'The lab’s chemistry analyzer. It automatically measures dozens of values in blood and urine samples, such as glucose, liver and kidney function.',
    '检测结果通过 HL7 消息自动回传到电子病历，医生不用手工录入。结果被篡改会导致误诊，所以它也在隔离的医疗物联网网段。',
    'Results are sent back to the EHR automatically as HL7 messages, so nobody has to type them in. Altered results could lead to misdiagnosis, so it too lives in the isolated medical-IoT segment.',
  ),
};
