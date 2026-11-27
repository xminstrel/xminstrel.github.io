这篇论文《Do Rigid-Body Simulators Dream of Soft Robots? Learning Contact-Rich Manipulation for Tendon-Driven Continuum Robots》（Shentu et al., 2026）的核心研究思路是：**基于连续体力学建立具有物理意义的仿真模型，利用真实数据进行参数校正，再利用校正后的仿真模型构建训练数据集，最终实现从仿真到现实的零样本迁移。**

对于我们目前的波纹管形态感知研究，主要值得参考的是仿真建模、真实数据校正、仿真数据集构建和仿真有效性评价这四个部分。

# **一、整篇论文的技术路线**

### **01**

**真实机器人及物理参数获取**

测量几何尺寸，获取材料属性，确定绳索布置

### **02**

**基于连续体力学建立仿真模型**

Kirchhoff 杆理论 + PCS 离散化 + MuJoCo

### **03**

**仿真模型理论验证**

SoRoSim / Cosserat 杆模型；随机静态加载、动态释放实验

### **04**

**真实实验数据集构建**

电机编码器获取绳索位移，光学跟踪仪获取末端三维坐标

### **05**

**Real-to-Sim 仿真模型校正**

贝叶斯优化系统辨识：结构刚度、绳索刚度、预张紧力

### **06**

**校正后仿真模型有效性验证**

独立真实测试集，末端位置误差及误差分布

### **07**

**仿真训练数据集构建**

MuJoCo 人工遥操作、目标位置随机化、成功轨迹筛选、数据清洗

### **08**

**深度学习模型训练**

ACT 模仿学习、AdamW 优化、观测噪声增强

### **09**

**Sim-to-Real 迁移验证**

真实机器人零样本部署，抓取与拨动开关任务成功率

需要注意，文章中实际上涉及三种不同用途的数据集，不能将它们混为一谈。

|数据集|数据来源|主要用途|
|---|---|---|
|仿真模型验证数据集|MuJoCo、SoRoSim|验证仿真模型在理论上的准确性|
|真实实验数据集|物理机器人、电机编码器、光学跟踪仪|校正仿真参数及独立测试|
|仿真训练数据集|校正后的 MuJoCo 模型|训练 ACT 模仿学习网络|

这种分层验证和数据集构建的思路，正是我们后续仿真实验方案可以借鉴的地方。

# **二、仿真模型的构建**

## **2.1 获取真实机器人的物理参数**

作者首先根据真实绳索驱动连续体机器人（TDCR）的结构参数和材料参数建立初始模型。

|参数|数值或配置|
|---|---|
|机器人长度|186.5 mm|
|驱动段数|3 段|
|绳索数量|9 根|
|骨架材料|镍钛合金 NiTi|
|骨架直径|1 mm|
|间隔圆盘数量|30 个|
|圆盘直径|10 mm|
|圆盘厚度|5 mm|
|绳索直径|0.5 mm|
|绕线轮直径|10 mm|

这些数据用于确定仿真模型的几何结构、绳索路径及初始物理参数。

## **2.2 基于 Kirchhoff 杆理论建立力学模型**

作者没有采用 SOFA 的有限元方法，而是使用 Cosserat 杆理论的一个特殊形式——Kirchhoff 杆理论。

该理论假设连续体主要产生弯曲和扭转变形，忽略轴向伸长和剪切变形。

根据论文 Figure 2 绘制的离散化原理示意图。

通过分段恒定应变（Piecewise Constant Strain，PCS）的方法，将连续体划分为 \(N\) 个小段，再利用刚性连杆和三自由度弹性关节模拟连续体的弯曲和扭转。

每个关节的刚度根据材料属性直接计算：

\[ k_{ix}=k_{iy}=\frac{EI}{l_i} \]

\[ k_{iz}=\frac{GJ}{l_i} \]

其中 \(E\) 为杨氏模量，\(G\) 为剪切模量，\(I\) 为截面惯性矩，\(J\) 为截面极惯性矩，\(l_i\) 为离散段长度。

这样就避免了完全凭经验设定各个关节的刚度。

## **2.3 在 MuJoCo 中实现仿真**

具体采用以下技术：

|建模对象|实现方法|
|---|---|
|连续体机器人|多刚体连杆模型|
|柔性变形|三自由度弹性关节|
|关节刚度|Kirchhoff 杆理论推导|
|绳索驱动|MuJoCo 原生 Tendon 模型|
|绳索路径|通过刚体上的离散路径点定义|
|环境接触|MuJoCo 原生接触求解器|
|仿真模型文件|MJCF|
|实际机器人模型离散段数|30|

绳索的作用力和力臂会随着机器人的形态变化而改变，而不是给每个关节施加固定的力矩。

最终建立如下映射关系：

\[ \underbrace{\mathbf q}_{\text{绳索位移}} \xrightarrow{\text{MuJoCo 物理仿真}} \underbrace{\mathbf X}_{\text{机器人状态与形态}} \]

Shentu 等 - 2026 - Do Rigid-Body Simulators Dream of Soft Robots Learning Contact-Rich Manipulation for Tendon-Driven(1).pdf

# **三、仿真模型验证数据集的构建**

在用真实数据校正模型之前，作者首先需要证明自己提出的刚体离散模型能够正确模拟连续体的变形。

因此，作者选择基于完整 Cosserat 杆理论的 **SoRoSim** 作为参考仿真模型。

这里实际上是一个 Sim-to-Sim 验证过程，即通过两个仿真模型之间的对比，判断新建立的仿真模型是否可靠。

## **3.1 静态仿真数据集**

### **（1）确定两种不同材料**

作者选择弹簧钢和 TPU 两种刚度差异很大的材料进行实验，验证模型的普适性。

|仿真参数|弹簧钢|TPU|
|---|---|---|
|杆长度|0.6 m|0.4 m|
|杆半径|0.8 mm|5 mm|
|杨氏模量|200 GPa|70 MPa|
|泊松比|0.33|0.4|
|密度|7870 kg/m³|1200 kg/m³|
|施加力的大小|0.20 N|0.30 N|
|施加力矩的大小|0.08 N·m|0.06 N·m|

需要注意，这两种材料是用于理论验证的测试对象，并不是最终真实机器人所采用的镍钛合金骨架。

### **（2）通过随机加载产生丰富的形态**

作者分别在柔性杆的中点和末端施加力与力矩，并随机改变重力方向。

随机加载产生的形态

力与力矩

根据论文 Figure 3 的实验原理绘制。

具体的随机化变量包括：

- 重力的三维方向；
    
- 中点力的三维方向；
    
- 中点力矩的三维方向；
    
- 末端力的三维方向；
    
- 末端力矩的三维方向。
    

力和力矩的大小固定，方向随机变化。

每次生成一组载荷条件后，分别在 MuJoCo 和 SoRoSim 中进行仿真，等待柔性杆达到静态平衡状态，然后比较两种模型输出的形态，定量评价以末端位置为主。

### **（3）仿真数据规模**

每种材料生成 **500 组静态平衡形态**，两种材料共 1000 组加载工况。

同时，作者测试了五种不同的离散程度：

\[ N\in\{25,35,50,70,100\} \]

也就是说，通过改变离散段数，观察模型精度是否随离散程度提高而提升。

为了理解数据组织形式，可以将这个数据集概括为：

\[ \mathcal D_{\mathrm{static}} = \left\{ (\mathbf u_i,\mathbf p_i^{sim}, \mathbf p_i^{ref}) \right\} \]

其中，\(\mathbf u_i\) 包含重力方向、中点力与力矩、末端力与力矩，\(\mathbf p_i^{sim}\) 和 \(\mathbf p_i^{ref}\) 分别是 MuJoCo 与 SoRoSim 输出的末端位置。

这是根据论文实验方法概括的数据结构，并非作者公开的数据文件格式。

## **3.2 动态仿真数据集**

静态实验只能验证平衡形态的准确性，因此作者又设计了动态释放实验（Tip-release protocol）。

① 加载至平衡

② 突然释放载荷

③ 阻尼振荡至稳定

动态释放实验及典型阻尼振荡响应示意，并非论文原始数据。

实验过程如下：首先随机设置重力方向和外部载荷，使柔性杆达到平衡。在 \(t=0\) 时刻突然撤去外部载荷，保留重力，使柔性杆产生自由阻尼振荡。随后记录末端位置和姿态随时间的变化，并比较两个仿真模型的动态响应。

作者针对两种材料共比较了 **20 条动态运动轨迹**。论文 Figure 5(a) 展示了一条持续 10 s 的动态验证轨迹。

动态数据包括：

\[ \mathbf X(t)= [x(t),y(t),z(t), \mathrm{roll}(t),\mathrm{pitch}(t),\mathrm{yaw}(t)] \]

通过这些数据，可以判断仿真是否准确反映柔性杆的动态特性，而不仅仅是最终的平衡形态。

Shentu 等 - 2026 - Do Rigid-Body Simulators Dream of Soft Robots Learning Contact-Rich Manipulation for Tendon-Driven(1).pdf

## **3.3 仿真模型的评价指标**

|评价指标|评价目的|
|---|---|
|平均末端位置误差|整体仿真精度|
|95% 分位数误差|大部分工况下的误差水平|
|最大末端位置误差|极端工况下的可靠性|
|归一化末端位置误差|消除不同机器人长度的影响|
|振荡频率|动态响应准确性|
|阻尼衰减|能量耗散特性准确性|
|离散收敛性|验证离散化方法是否有效|
|实时运行倍率 RTF|仿真计算效率|

归一化末端位置误差：

\[ e_i=\frac{\|\mathbf p_i^{sim}-\mathbf p_i^{ref}\|_2} {L}\times100\% \]

实时运行倍率：

\[ RTF=\frac{T_{\mathrm{simulation}}} {T_{\mathrm{computation}}} \]

当 RTF 大于 1 时，意味着仿真运行速度快于真实时间。

### **实验结果**

静态平均误差（N=50）

# **0.20%**

相对于柔性杆总长度

静态最坏情况误差（N=50）

# **约 1%**

弹簧钢动态平均末端误差

# **低于 0.5%**

TPU 动态平均末端误差

# **低于 1%**

作者还从理论上推导出离散误差的收敛阶：

\[ e\sim O\left(\frac{1}{N^2}\right) \]

这意味着随着离散段数增加，静态离散近似误差会以二阶收敛的趋势减小。

综合计算效率和仿真精度，作者认为采用 30～50 个离散段、仿真频率不超过 500 Hz 是比较合适的工作区间。

# **四、真实数据集构建与仿真模型校正**

## **4.1 真实数据集构建**

在完成理论验证后，作者开始利用真实机器人进行系统辨识（System Identification）。

**改变 9 根绳索的收放长度**

通过电机驱动连续体产生不同形态

**电机编码器**

测量电机转角\(\Delta l=r\Delta\theta\)9 维绳索位移

**NDI Lyra 光学跟踪仪**

跟踪末端标记点\(\mathbf p=[x,y,z]^T\)3 维末端位置

**真实实验数据集**

\(\mathcal D_{real}=\{(\mathbf q_i,\mathbf p_i^{real})\}\)

参数辨识集优化物理参数

独立测试集验证校正后精度

根据论文第 4.2 节及附录 D，真实数据包括：

|数据|维度|采集方法|
|---|---|---|
|绳索收放位移|9|电机编码器与绕线轮几何换算|
|末端位置|3|光学跟踪仪|
|时间序列|—|图 6 展示了随时间变化的驱动和末端轨迹|

论文没有明确给出真实数据的样本数量、训练测试划分比例以及具体采样频率。

## **4.2 利用贝叶斯优化校正仿真模型**

将真实数据中的绳索位移输入仿真模型，获得对应的仿真末端坐标，然后与真实末端坐标进行比较。

使用贝叶斯优化寻找最合适的物理参数。

待优化参数包括：

|参数|作用|
|---|---|
|结构刚度|描述连续体的弹性变形特性|
|绳索刚度|描述绳索自身的弹性|
|绳索预张紧力|描述绳索的初始张紧状态|

可以将优化目标概括为：

\[ \boldsymbol\theta^* =\arg\min_{\boldsymbol\theta} \mathcal L(\mathbf p^{sim},\mathbf p^{real}) \]

例如，可以使用下面的平均位置误差作为目标函数：

\[ \mathcal L= \frac{1}{M}\sum_{i=1}^{M} \left\| f_{\mathrm{sim}}(\mathbf q_i;\boldsymbol\theta) -\mathbf p_i^{real} \right\|_2 \]

这里的具体损失函数是根据作者描述给出的可行实现，原文没有公开损失函数的确切表达式。

整个过程就是不断修改 MuJoCo 中的物理参数、重复运行仿真、计算位置误差，再通过贝叶斯优化选择下一组参数，直到找到与真实机器人较为接近的仿真模型。

## **4.3 校正后模型验证**

在未参与参数优化的真实测试集上进行验证，最终得到：

平均末端位置误差

# **7.7 mm**

归一化位置误差

# **4.1%**

这说明模型具备一定的真实运动预测能力，但论文未报告校正前的误差，因此无法定量判断系统辨识使精度提升了多少。

此外，作者只验证了末端位置，没有验证整段连续体的形态误差。

Shentu 等 - 2026 - Do Rigid-Body Simulators Dream of Soft Robots Learning Contact-Rich Manipulation for Tendon-Driven(1).pdf

# **五、用于深度学习的仿真数据集是怎么构建的？**

这是文章后半部分最关键的内容，也是仿真模型最终发挥作用的地方。

作者完成真实数据校正后，将仿真模型的物理参数固定下来，再在仿真环境中采集大量机器人操作数据用于深度学习。

## **5.1 确定机器人任务**

[Tongjia Zheng / Continuum Robotics Labratory](https://images.openai.com/static-rsc-4/LR0Eu6bQEMbFjhvmYdujyuMUUneq7l1RbuPLnJ23edVZL80O09mlkXMmuEf6nC5JWuqx3_3tgGlAnD-LtqE_Gbzt40x7iCqCS3uGx-CFsCwgyAmlf7d1n75I12AMSEBf2BaVU7RW3AwGHrdM0UVEPB4AYm2ZMH7Fr-Kjk69aDRc?purpose=inline)

**任务一：全身抓取（Whole-body Grasping）**

利用连续体机器人的柔性身体包裹圆柱体，将圆柱体抓起并放入指定容器。主要考验大范围形态变化及分布式接触能力。

[Tongjia Zheng / Continuum Robotics Labratory](https://images.openai.com/static-rsc-4/LR0Eu6bQEMbFjhvmYdujyuMUUneq7l1RbuPLnJ23edVZL80O09mlkXMmuEf6nC5JWuqx3_3tgGlAnD-LtqE_Gbzt40x7iCqCS3uGx-CFsCwgyAmlf7d1n75I12AMSEBf2BaVU7RW3AwGHrdM0UVEPB4AYm2ZMH7Fr-Kjk69aDRc?purpose=inline)

**任务二：拨动开关（Flip Switch）**

连续体机器人从墙壁后方接近开关，通过弯曲与环境接触完成拨动动作。主要考验局部变形和精确施力能力。

作者分别为两个任务建立独立的训练数据集。

## **5.2 采用目标位置随机化增加数据多样性**

作者在每次仿真实验开始时，将目标物体放置在不同的位置，使机器人需要采取不同的运动轨迹才能完成任务。

根据论文附录 Table 5，随机化范围如下：

|目标物体|X 坐标 (m)|Y 坐标 (m)|Z 坐标 (m)|
|---|---|---|---|
|圆柱体|0.47～0.72|-0.20～0.20|0.24|
|开关|0.66～0.78|-0.06～0.24|0.475～0.55|

所有实验中，机器人都从相同的初始状态出发，只有目标物体的位置发生变化。

特别值得注意的是，作者**没有对机器人的物理参数进行域随机化（Domain Randomization）**。

机器人刚度、阻尼和绳索属性均保持固定，采用前面系统辨识确定的参数。物体质量、摩擦、开关几何尺寸和拨动力则手动调整至与真实环境相符。

这样做是为了证明仿真模型本身具有足够高的真实性，而不是依靠大范围物理参数随机化弥补仿真误差。

## **5.3 通过人工遥操作生成仿真轨迹**

作者并不是通过随机输入大量绳索位移来生成最终训练数据集，而是通过键盘遥操作（Teleoperation）的方式，在 MuJoCo 中人工控制机器人完成任务。

**人工操作**

键盘输入

**MuJoCo**

执行机器人动作

**记录轨迹**

状态与动作

判断任务是否成功

成功：保留数据

失败：丢弃数据

人工操作员不断改变机械臂各个关节的位置和连续体机器人的绳索位移，控制机器人完成抓取或拨动开关任务。

每个任务采集 **50 条成功示范轨迹**。失败的操作轨迹不会被加入训练数据集。

## **5.4 具体采集了哪些仿真数据？**

每一帧数据包含机器人当前的观测状态（Observation）以及人工操作所给出的动作指令（Action）。

### **Observation：19 维输入数据**

|数据内容|维度|
|---|---|
|Franka 机械臂关节位置|7|
|连续体机器人的绳索位移|9|
|目标物体的三维坐标|3|
|合计|19|

\[ \mathbf o_t= [\mathbf q^{arm}_t,\mathbf q^{tendon}_t, \mathbf p^{object}_t]\in\mathbb R^{19} \]

### **Action：16 维输出数据**

|数据内容|维度|
|---|---|
|机械臂目标关节位置|7|
|连续体机器人目标绳索位置|9|
|合计|16|

\[ \mathbf a_t= [\mathbf q^{arm}_{cmd,t}, \mathbf q^{tendon}_{cmd,t}] \in\mathbb R^{16} \]

因此，每一条仿真轨迹可以表示为：

\[ \tau_i= \{(\mathbf o_1,\mathbf a_1), (\mathbf o_2,\mathbf a_2),\ldots, (\mathbf o_T,\mathbf a_T)\} \]

整个仿真训练数据集则为：

\[ \mathcal D_{\mathrm{sim}} =\{\tau_1,\tau_2,\ldots,\tau_{50}\} \]

每个任务分别建立一个这样的数据集。

**注意，作者没有将完整中心线、局部曲率或每个离散关节的角度作为神经网络的训练标签。** 因为他的任务是机器人操作策略学习，而不是软体机器人的形态重建。

## **5.5 仿真数据集的清洗**

作者以 60 Hz 的频率记录仿真数据，但是由于键盘操作存在停顿，很多连续帧的机器人状态完全相同。

因此，作者删除了连续重复帧。判定两个相邻状态是否相同的数值容差为：

\[ \varepsilon=10^{-9} \]

这样可以避免训练出来的模型在实际操作过程中出现不必要的停顿。

数据集最终规模如下：

|数据集参数|全身抓取|拨动开关|
|---|---|---|
|成功轨迹数量|50|50|
|原始数据帧数|49,658|44,100|
|重复帧比例|44.4%|43.3%|
|清洗后数据帧数|27,632|25,003|
|记录频率|60 Hz|60 Hz|
|清洗后平均轨迹时长|约 9 s|约 8 s|

### **仿真数据清洗前后对比**

原始数据

清洗后数据

**全身抓取**

49,658

27,632

**拨动开关**

44,100

25,003

两个任务共采集 93,758 帧原始数据，清洗后保留 52,635 帧。

作者表示，熟练之后，每个任务的 50 条示范轨迹大约需要 12～20 分钟即可完成采集，包括环境重置、失败轨迹丢弃以及数据保存等操作。

这也说明了使用仿真构建数据集能够降低真实实验的数据采集成本。

## **5.6 数据增强与预处理**

为了缩小真实传感器数据与仿真数据之间的差距，作者在训练时对观测数据加入高斯噪声（Gaussian Noise）。

\[ \tilde{\mathbf o}_t=\mathbf o_t+\boldsymbol\epsilon \]

\[ \boldsymbol\epsilon\sim\mathcal N(0,\Sigma) \]

噪声主要添加到机械臂关节位置、绳索观测值以及目标物体位置上。

同时，对观测数据进行归一化处理。

需要注意，作者随机化的是目标位置和观测噪声，而不是结构刚度等物理参数。

Shentu 等 - 2026 - Do Rigid-Body Simulators Dream of Soft Robots Learning Contact-Rich Manipulation for Tendon-Driven(1).pdf

Shentu 等 - 2026 - Do Rigid-Body Simulators Dream of Soft Robots Learning Contact-Rich Manipulation for Tendon-Driven(1).pdf

# **六、深度学习模型训练**

作者采用 ACT（Action Chunking with Transformers）进行模仿学习。

ACT 的核心思想是根据当前机器人状态，预测未来一段时间内应该执行的一系列动作，而不是每次只预测一个动作。

**19 维状态输入**

7 个机械臂关节位置 + 9 个绳索位移 + 3 个目标坐标

**ACT 模型**

Transformer + VAE 潜变量

**未来 75 步动作序列**

**控制机械臂和连续体机器人**

其具体模型参数如下：

|参数|设置|
|---|---|
|学习算法|ACT|
|优化器|AdamW|
|训练迭代次数|50,000|
|学习率|\(10^{-5}\)|
|权重衰减|\(10^{-4}\)|
|隐藏层维度|512|
|Attention Heads|8|
|Encoder 层数|4|
|Decoder 层数|1|
|VAE 潜变量维度|32|
|Dropout|0.1|
|Action Chunk Size|75|

两个机器人操作任务分别训练相应的控制策略。

Shentu 等 - 2026 - Do Rigid-Body Simulators Dream of Soft Robots Learning Contact-Rich Manipulation for Tendon-Driven(1).pdf

# **七、仿真数据集的有效性验证**

文章最终通过 Sim-to-Real 迁移实验，间接验证仿真数据集是否足以支持真实机器人完成操作任务。

也就是说，作者将完全在仿真环境中训练的 ACT 模型直接部署到真实机器人上，不再使用真实操作示范数据进行微调。

这就是零样本迁移（Zero-shot Sim-to-Real Transfer）。

## **7.1 评价指标：任务成功率**

\[ SR=\frac{N_{\mathrm{success}}}{N_{\mathrm{total}}} \times100\% \]

实验结果如下：

![Chart](data:image/png;base64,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)

■ 仿真成功率

■ 真实成功率

|实验任务|仿真成功率|真实成功率|
|---|---|---|
|全身抓取|73/100，73%|16/21，76%|
|拨动开关|73/100，73%|18/23，78%|

两个任务的真实成功率均没有出现明显下降，说明仿真数据集训练出来的模型能够迁移到真实机器人上。

但由于真实实验次数相对较少，不能据此认定真实成功率在统计意义上显著高于仿真成功率。

## **7.2 作者从哪些方面证明仿真有效？**

|验证层次|验证方法|评价指标|实验结果|
|---|---|---|---|
|理论正确性|MuJoCo 与 SoRoSim 对比|静态末端误差|平均约 0.2%|
|动态准确性|自由振荡实验|动态末端误差、振荡频率、阻尼|平均误差低于 1%|
|数值收敛性|改变离散段数量|误差收敛阶|\(O(1/N^2)\)|
|真实物理准确性|独立真实测试集|末端位置误差|7.7 mm，4.1%|
|计算效率|不同离散段数和仿真频率|RTF|推荐区间内能够实时运行|
|数据集应用有效性|ACT 训练与真实部署|任务成功率|76%、78%|

这里有一个很重要的区别：**作者没有直接评价训练数据集的形态多样性、形态覆盖率或数据分布相似性，而是通过最终的真实操作任务成功率间接验证仿真数据集的有效性。**

Shentu 等 - 2026 - Do Rigid-Body Simulators Dream of Soft Robots Learning Contact-Rich Manipulation for Tendon-Driven(1).pdf

# **八、这篇论文对我们波纹管仿真实验的启发**

结合我们目前要研究的波纹管电容形态感知，我觉得可以借鉴其整体研究框架，但数据集的构建方法需要修改。

## **8.1 两个研究方案的对比**

|研究环节|这篇论文|我们的研究|
|---|---|---|
|研究对象|绳索驱动连续体机器人|绳索驱动软体波纹管|
|仿真软件|MuJoCo|SOFA|
|力学建模|Kirchhoff 杆离散模型|有限元模型|
|仿真驱动输入|绳索位移|绳索位移|
|真实测量设备|光学跟踪仪|双目视觉相机|
|真实形态数据|末端三维坐标|多个标记点三维坐标|
|仿真校正算法|贝叶斯优化|贝叶斯优化或其他参数辨识算法|
|仿真校正目标|末端位置误差最小化|整体形态和局部夹角误差最小化|
|仿真数据生成|人工遥操作|绳索位移组合采样|
|数据多样性来源|随机目标物体位置|不同驱动方向、幅度及组合|
|学习算法|ACT|POD、AE、Dual AE 等候选方案|
|最终研究目标|机器人操作控制|电容驱动的三维形态重建|

## **8.2 我们的仿真形态数据集应该怎么构建？**

这篇论文实际上给我们提供了两种仿真数据生成思路。

一种是前面的**随机载荷生成形态**，另一种是后面的**基于特定任务和驱动输入生成运动轨迹**。

由于我们的目标不是完成特定操作任务，而是获取尽可能丰富且物理合理的波纹管形态，因此我更建议采用绳索位移组合采样的方法。

**构建绳索位移输入空间**

\(\mathbf q=[\Delta l_1,\Delta l_2,\ldots,\Delta l_K]\)

**网格采样**

系统覆盖基础驱动工况

**拉丁超立方采样**

覆盖高维驱动组合

**随机采样**

增加非规则形态

**连续轨迹采样**

获得动态及加载卸载数据

**输入经过真实数据校正的 SOFA 模型**

有限元求解、绳索驱动、几何变形

**网格节点坐标**

完整几何形态

**标记点坐标**

与真实视觉数据对应

**局部褶皱夹角**

与电容传感对应

**曲率、伸长与扭转**

形态特征

**数据筛选及质量评价**

剔除不收敛、非物理形态及无效重复数据

**波纹管仿真形态数据集**

用于 POD 降维、AE 训练及后续形态重建

这里我建议我们的仿真数据集至少保留以下内容：

|数据|符号|主要用途|
|---|---|---|
|各根绳索位移|\(\mathbf q\)|记录形态产生条件|
|有限元节点三维坐标|\(\mathbf X\)|完整形态重建|
|对应标记点三维坐标|\(\mathbf P\)|Real-to-Sim 参数校正|
|波纹管中心线坐标|\(\mathbf S\)|整体形态分析|
|局部褶皱夹角|\(\boldsymbol\alpha\)|电容与形态映射|
|局部曲率|\(\boldsymbol\kappa\)|形态特征提取|
|电极相对位置和姿态|\(\mathbf G\)|后续电容计算|
|轴向伸长与扭转|\(\boldsymbol\eta\)|丰富三维形态描述|

其中有限元节点坐标是最基础的数据，其他很多形态参数都可以通过节点坐标进一步计算得到。

## **8.3 我们应该如何评价仿真数据集是好的？**

我建议将评价体系划分为四个层次，这比仅仅使用末端位置误差更加符合我们的研究目标。

|评价层次|具体评价指标|要证明的问题|
|---|---|---|
|数值可靠性|网格收敛性、时间步长收敛性、求解成功率|仿真计算是否可靠|
|物理真实性|多点位置 RMSE、中心线误差、褶皱夹角 MAE、校正前后误差|仿真形态是否符合真实形态|
|数据集质量|形态覆盖率、PCA/POD 空间分布、形态多样性、非物理样本比例|仿真数据是否足够丰富|
|下游任务有效性|真实测试集形态重建误差、少样本实验、消融实验|仿真数据是否真正有助于学习|

其中，下游任务有效性建议至少设置以下四组对照实验：

|实验组|训练数据|
|---|---|
|A 组|仅使用少量真实数据|
|B 组|少量真实数据 + 未校正仿真数据|
|C 组|少量真实数据 + 校正后的仿真数据|
|D 组|大量真实数据（参考基准）|

在相同的独立真实测试集上比较各组的形态重建精度。对于涉及电容输入的模型，还需要保证各组拥有可用且可比较的电容—形态配对关系，不能直接把纯仿真形态当作带电容标签的数据。

如果 C 组显著优于 A 组和 B 组，并且接近 D 组，就能够为以下结论提供实验依据：仿真数据能够减少真实数据采集需求，Real-to-Sim 校正能够提高仿真数据的应用价值。

# **九、文献技术路线总结（可直接用于文献调研文档）**

### Shentu et al.（2026）：基于系统辨识的软体连续体机器人仿真及 Sim-to-Real 迁移

**仿真建模方法：** 基于 Kirchhoff 杆理论和分段恒定应变（PCS）方法，将绳索驱动连续体机器人离散为由刚性连杆和三自由度弹性关节组成的多刚体系统。根据材料属性和几何参数推导关节刚度，并在 MuJoCo 中利用原生绳索驱动模型及接触求解器实现机器人变形与环境交互仿真。

**仿真模型初步验证：** 以基于 Cosserat 杆理论的 SoRoSim 作为参考模型，选取弹簧钢和 TPU 两种材料，通过随机改变重力方向、中点载荷和末端载荷的方向，为每种材料生成 500 组静态平衡形态，并进行共 20 条动态释放轨迹的对比实验。通过末端位置误差、振荡频率、阻尼衰减、离散收敛性及实时运行倍率评价仿真模型的准确性和计算效率。

**真实数据采集与模型校正：** 利用电机编码器获取九根驱动绳索的位移，通过 NDI Lyra 光学跟踪仪获取对应的机器人末端三维坐标，构建绳索位移与末端位置对应的真实实验数据集。采用贝叶斯优化进行系统辨识，以最小化真实末端位置与仿真末端位置之间的差异为目标，对结构刚度、绳索刚度及预张紧力进行参数优化。校正后的模型在独立真实测试集上的平均末端位置误差为 7.7 mm，占机器人总长度的 4.1%。

**仿真数据集构建：** 基于校正后的 MuJoCo 模型，通过随机改变目标物体位置增加操作场景的多样性，并采用人工键盘遥操作分别采集全身抓取和拨动开关两个任务的成功轨迹。每个任务采集 50 条示范轨迹，以 60 Hz 记录包含 19 维观测状态和 16 维动作指令的数据。通过成功轨迹筛选、连续重复帧删除等方法进行数据清洗，最终分别获得 27,632 帧和 25,003 帧有效训练数据。训练过程中采用观测归一化和高斯噪声增强，以减小仿真与真实传感数据之间的差异。

**仿真数据有效性验证：** 利用仿真数据集训练 ACT 模仿学习模型，并直接部署至真实机器人，无需真实操作示范数据进行微调。全身抓取和拨动开关任务的真实成功率分别达到 76% 和 78%，与仿真环境中的成功率相近，从下游任务层面验证了仿真模型及仿真数据集的应用有效性。

**对本研究的启发：** 可借鉴该文献中基于真实驱动输入与形态观测进行物理参数辨识的方法，利用绳索位移和双目视觉获得的波纹管多点三维坐标对 SOFA 有限元模型进行校正。在此基础上，通过不同绳索位移组合生成多样化的仿真形态数据，并从数值收敛性、真实形态误差、数据覆盖率以及下游形态重建精度等方面建立仿真数据集质量评价体系。

这篇论文最值得我们学习的并不是 MuJoCo 或 ACT 本身，而是它建立的完整研究逻辑：

**物理建模 → 理论验证 → 真实数据校正 → 独立测试验证 → 仿真数据生成 → 下游模型训练 → 真实应用验证。**

我们后续完全可以按照这个逻辑组织波纹管仿真实验，并进一步补充整体形态误差、局部褶皱夹角误差及数据集覆盖率等更适合形态感知研究的评价指标。