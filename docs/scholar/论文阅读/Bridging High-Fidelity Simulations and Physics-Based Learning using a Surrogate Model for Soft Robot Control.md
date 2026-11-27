# **Hong et al.（2026）论文技术路线与实验方法整理**

**论文名称：** Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot Control

**发表期刊：** Advanced Intelligent Systems

**研究机构：** 韩国首尔大学（SNU）、波士顿大学

**研究对象：** 由三个气动波纹管组成的并联软体机械臂。

**关键词：** SOFA、有限元仿真（FEM）、模型降阶（MOR）、POD、Transformer、PINN、代理模型（Surrogate Model）、PyBullet、强化学习、Sim2Real。

**论文链接：** [DOI: 10.1002/aisy.202500696](https://doi.org/10.1002/aisy.202500696?utm_source=chatgpt.com)

**开源代码：** [GitHub — SoftRobot_sim2real](https://github.com/SNU-SRBL/SoftRobot_sim2real?utm_source=chatgpt.com)

# **一、研究目的与核心思路**

这篇论文主要解决软体机器人研究中的三个问题：

- 真实软体机器人实验数据采集成本较高，反复实验容易损伤机器人。
    
- SOFA 等有限元仿真平台虽然能够较准确地模拟软体机器人的非线性变形，但计算速度较慢。
    
- PyBullet 等物理仿真平台计算速度较快，适合强化学习，但难以直接准确模拟软体机器人的连续变形。
    

因此，作者提出了一套连接三个研究域的技术框架。

[医学院廖洪恩课题组在气动软体机器人领域获得重要进展-清华大学](https://images.openai.com/static-rsc-4/Ci-ZXZbsDA4bCe6oqk2-_DJYdVbMqjYOhxqs9ww8YE3JAxy7lgUiDlyYcApchDuShCaFuNjuODyFI5aLu7u2p0G8iJoqEHI5rrAByHq1hlqvSGYBZ7LX3pewzLkIi5ZvPnPwc2yi-oQFwNBtPD0H8T-xB1LUcGRz08_USMuI0H0?purpose=inline)

**Real Robot**

真实软体机器人

提供真实数据与最终实验验证。

[Step 2: Modeling and simulating deformations | Soft Robotics Toolkit](https://images.openai.com/static-rsc-4/j-YPovxakvUjQdY5zm2gjaxtWuMMKj5VqAFcIikTqsnI9TqsGZVZElaID0BswfYWAYn-1q4Yo_X4sPhbAfCiFdMNu5iaijQAXc1c4ZBEXi_b1uJ5LxwSYV0cBHOmCgn0Ou-R5ae9p0pTO_czx9G8_65SJi-IOCPNY9rrqsDskng?purpose=inline)

**SOFA**

高保真有限元仿真

模拟真实变形，生成大规模数据。

[Sim-to-real transfer of co-optimized soft robot crawlers | Autonomous Robots](https://images.openai.com/static-rsc-4/93x890og4OYrV_2H11-q3HV02rc88ICallhxdwhLIa2BpK_nK0FmOUryZrVZz6ekfbLa_r3iRd9obD5oF07gDjHmQwy_rHWDQ63PkGpbO7jkhd7R3LjE_ZZWNlSVdFTKiHKN3uzq5jQIzTvKTas_6YvT01JE0ibosptliaVUu8g?purpose=inline)

**PyBullet**

快速代理物理仿真

加速机器人控制策略训练。

核心思想是：先保证仿真的准确性，再解决仿真的计算效率问题，最后利用高效仿真环境进行控制策略学习，并将控制策略迁移回真实机器人。

这是一套完整的 **Real → Sim → Sim → Real** 技术路线。

# **二、整篇论文的技术路线**

阶段一 · Real

**真实机器人实验数据采集**

三路气压控制、多相机运动捕捉、末端力传感器

输出：驱动输入、形态状态、运动状态、外力数据

阶段二 · Real-to-Sim

**SOFA 高保真有限元模型构建与校正**

四面体网格、超弹性材料模型、材料参数辨识、MLP 驱动映射

输出：与真实机器人较为一致的 FEM 模型

阶段三 · FEM Dataset

**仿真数据采集与模型降阶**

随机气压及外力、有限元节点快照、SVD、POD

输出：降阶模型及大规模形态动力学数据集

阶段四 A

**动力学模型学习**

Transformer + PINN

MLP 逆动力学

预测运动状态及所需气压

阶段四 B

**PyBullet 代理模型**

刚性连杆与关节

L-BFGS-B 优化 + MLP

实现快速物理仿真

阶段五 · Learning

**强化学习控制策略训练**

Gymnasium、SAC、PPO、Behavior Cloning

输出：轨迹跟踪、力控制、混合控制策略

阶段六 · Sim-to-Real

**控制策略迁移与真实实验验证**

关节指令转换、气压映射、移动平均滤波、真实机器人执行

评价：位置误差、力误差、泛化性、抗干扰能力

以上技术路线对应论文 Figure 1 及第 3–7 节的主要研究内容。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

下面分别展开每个阶段的具体实现方法。

# **三、阶段一：真实机器人实验与数据采集**

## **3.1 实验平台搭建**

论文中的机器人由三个气动波纹管连接上下两块刚性板构成。底板固定，顶板可以随三个波纹管的伸缩产生空间运动。

|硬件设备|具体作用|
|---|---|
|三个气动波纹管|实现伸长、收缩和空间弯曲|
|三个独立气压调节器|分别控制三个波纹管|
|多相机运动捕捉系统|采集机器人三维运动状态|
|光学标记点|提供视觉跟踪特征|
|Load Cell 力传感器|测量末端外部作用力|
|MCU|执行真实机器人控制指令|

## **3.2 实验数据采集方法**

通过改变三个波纹管的气压组合，使机器人产生不同程度、不同方向的弯曲及伸缩。

|实验参数|具体设置|
|---|---|
|独立驱动输入|3 路气压|
|真实数据采集气压范围|−20～30 kPa|
|系统定义的工作气压范围|−20～35 kPa|
|不同气压配置数量|5000 组|
|采集方式|施加气压、保持至稳定、记录运动|
|形态测量方法|光学运动捕捉|
|外力测量方法|末端力传感器|

注意，工作气压范围与真实数据采集时使用的气压范围并不完全相同，论文分别给出了这两个范围。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

## **3.3 具体采集的数据**

根据论文 Figure 2(c)、2(d) 绘制的形态变量与视觉测量原理示意图。

|数据类别|符号|维度|具体内容|
|---|---|---|---|
|驱动输入|\(P_R\)|3|三个波纹管内部气压|
|外部载荷|\(\tau_R\)|3|末端三方向外力|
|末端位置|\(p_R\)|3|TCP 三维坐标|
|主干弧长|\(l_R\)|1|机器人主干长度|
|曲率|\(\kappa_R\)|1|主干弯曲程度|
|末端姿态|\(q_R\)|3|顶板相对于底板的方向|
|状态变化速度|\(\dot X_R\)|8|对应状态变量的变化速度|

将这些形态参数组合成状态向量：

\[ X_R(t)= [p_x,p_y,p_z,l,\kappa,q_1,q_2,q_3]^T \]

完整真实数据的概念表达为：

\[ D_R= \left\{ P_R(t),\tau_R(t),X_R(t),\dot X_R(t) \right\} \]

这里需要区分，光学运动捕捉直接提供的是标记点或被跟踪物体的空间信息，弧长、曲率等参数需要根据形态信息进一步计算。论文正文没有给出完整的原始数据字段、标记点布置细节及计算方法，也没有说明 5000 组气压实验全部包含非零外力。

**本阶段的目的：** 获得真实机器人的驱动—形态对应关系，为后续 SOFA 模型标定提供真实参考。

# **四、阶段二：SOFA 高保真模型构建及校正**

对应论文第 3.1 节和第 3.2 节。

## **4.1 有限元模型构建**

作者使用 SOFA 构建了与真实机器人对应的有限元模型。

|具体技术|实现方法|
|---|---|
|几何建模|复现三个波纹管及上下板结构|
|有限元离散化|四面体体积网格（Tetrahedral Mesh）|
|气腔建模|三个独立的内部气腔网格|
|材料模型|非线性超弹性材料模型|
|边界条件|固定底板，允许顶板运动|
|驱动方式|对内部气腔施加压力|
|数值求解|边界条件与二次规划（QP）求解器|
|状态提取|末端位置、弧长、曲率、姿态|

构建后的 SOFA 模型可以表示为：

\[ X_S=F_{\mathrm{FEM}}(P_S,\tau_S;\eta) \]

其中 \(\eta\) 表示模型材料及力学参数。

## **4.2 材料参数辨识**

首先对 SOFA 中的物理参数进行优化，使机器人在仿真中的变形特性接近真实情况。

主要优化参数包括杨氏模量 \(E\)、泊松比 \(\nu\) 和超弹性本构方程相关参数。

按照参数辨识原理，可以将优化目标理解为：

\[ \eta^*=\arg\min_{\eta} \sum_{i=1}^{N} \|X_S^{(i)}-X_R^{(i)}\|^2 \]

这是对材料标定过程的解释性数学表达。论文正文明确说明进行了上述材料参数优化，但具体优化算法和目标函数的实现细节位于补充材料第 2 节。

## **4.3 基于 MLP 的驱动输入映射**

由于真实系统和有限元模型仍然存在差异，作者进一步训练多层感知机（MLP），建立真实气压和仿真气压之间的映射。

\[ \boxed{P_S=f_{RS}(P_R)} \]

**真实机器人**

真实气压 \(P_R\)

真实机器人

真实形态 \(X_R\)

**SOFA 仿真**

\(P_S=f_{RS}(P_R)\)

FEM 模型

仿真形态 \(X_S\)

**比较形态误差**

\(\mathrm{RMSE}(X_R,X_S)\)

通过调整真实气压对应的等效仿真气压，使仿真输出与真实机器人状态尽可能一致。

论文 Figure 2(d) 给出了这一输入映射过程及形态 RMSE 校正目标。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

这里需要特别注意：MLP 学习的是**驱动输入空间的映射关系**，并不是直接学习真实形态与仿真形态之间的坐标修正关系。

## **4.4 校正有效性评价**

作者比较真实机器人与 SOFA 的可达空间，并对五种状态变量计算误差。

|评价指标|平均误差 ± 标准差|
|---|---|
|末端位置误差|1.40 ± 0.62 mm|
|主干弧长误差|0.30 ± 0.06 mm|
|末端姿态误差|0.35 ± 0.08°|
|曲率误差|0.21 ± 0.04 mm⁻¹|
|末端速度误差|12.69 ± 4.29 mm/s|
|MLP 气压映射误差|0.13 ± 0.02 kPa|

来源：论文 Table 1，数值和单位按照原表保留。

### **真实机器人与 SOFA 的位置及弧长误差**

末端位置

**1.40** **±** **0.62** **mm**

弧长

**0.30** **±** **0.06** **mm**

此外，作者使用 Min-Max 归一化将不同物理量的误差进行归一化，并绘制雷达图（Figure 7b）。

需要注意的是，论文正文没有明确展示标定前后的误差对照，也没有充分说明真实标定数据和独立测试数据的划分方式。因此这些指标说明了作者所报告的标定后精度，但不能直接得出标定使误差降低了多少。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

**本阶段的输出：** 一个经过物理参数校正及驱动输入校正的高保真 SOFA 有限元模型。

# **五、阶段三：POD 模型降阶与大规模仿真数据集**

对应论文第 3.3 节、第 6.2 节。

## **5.1 为什么需要进行 POD 降阶？**

SOFA 有限元模型包含大量网格节点。

假设模型有 \(N\) 个有限元节点，每个节点包含三个方向的位移，则完整的形态状态具有 \(3N\) 个自由度。

例如，一个包含 10000 个节点的模型，其完整节点位移向量就有 30000 维。

但实际上，软体机器人在运动时，大部分节点之间存在很强的运动相关性。例如整体弯曲时，相邻节点往往具有相似的位移趋势。

因此，作者使用 **POD（Proper Orthogonal Decomposition，适当正交分解）** 提取主要形变模式，以少量广义坐标近似表示整个有限元模型。

## **5.2 POD 具体实现方法**

**第一步：采集有限元节点形变快照。**

在不同气压和外力条件下运行 SOFA，记录各个网格节点的三维位移。

\[ d(t)= [d_{1x},d_{1y},d_{1z},\ldots,d_{Nz}]^T \]

**第二步：构建快照矩阵（Snapshot Matrix）。**

\[ S= [d(t_1),d(t_2),\ldots,d(t_M)] \]

\[ S\in\mathbb R^{3N\times M} \]

其中 \(M\) 为采集的形态快照数量。

**第三步：对快照矩阵进行奇异值分解（SVD）。**

\[ S=U\Sigma V^T \]

其中 \(U\) 表示空间形变模式，\(\Sigma\) 表示各模式对应的奇异值，\(V\) 描述模式随样本或时间的变化。

**第四步：选取前** \(r\) **个主要形变模式。**

\[ \Phi=[u_1,u_2,\ldots,u_r] \]

从而得到低维表达：

\[ \boxed{d(t)\approx\Phi a(t)} \]

其中 \(a(t)\in\mathbb R^r\) 是 POD 广义坐标。

POD 通过少量主要形变模式及其组合系数表示高维形态。

作者还专门保留了末端节点和潜在接触边界节点，以尽可能保留与控制和接触有关的形变信息。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

## **5.3 SOFA 仿真数据采集**

|仿真实验参数|具体设置|
|---|---|
|驱动输入|随机三路气压|
|气压范围|−20～30 kPa|
|外部载荷|随机末端外力|
|外力最大值|2 N|
|仿真时间步长|0.01 s|
|数据输出频率|5.56 Hz|
|仿真快照数量|超过 100000 帧|
|动力学训练数据量|约 2000000 个样本|

### **论文中不同阶段的数据规模**

真实实验

**5,000 组气压配置**

FEM 形变快照

**超过 100,000 帧**

FEM 动力学训练

**约 2,000,000 个样本**

三个阶段统计口径不同，条形长度仅作规模示意。

作者通过仿真大量生成：

\[ D_S= \{P_S(t),\tau_S(t),X_S(t),\dot X_S(t)\} \]

包括气压、外力、机器人形态状态以及状态变化速度，并在 FEM 降阶过程中使用节点位移快照。

## **5.4 POD 与仿真数据集的评价指标**

论文正文主要通过后续动力学模型的预测精度和代理模型表现，体现降阶模型及仿真数据集的有效性。

不过，正文没有明确报告以下指标的具体数值：

|指标|正文是否给出|
|---|---|
|POD 保留模态数量|未明确给出|
|POD 累计能量贡献率|未明确给出|
|POD 节点重建 RMSE|未明确给出|
|FEM 降阶前后计算时间对比|未给出完整定量对照|
|仿真训练数据量|已给出|
|降阶后数据用于动力学预测的误差|已给出|

因此，如果你们后续借鉴该方法进行形态重建，建议额外计算 POD 累计能量贡献率：

\[ E_r= \frac{\sum_{i=1}^{r}\sigma_i^2} {\sum_{i=1}^{n}\sigma_i^2} \]

以及不同模态数量对应的形态重建误差。这两项属于对你们实验的建议，并非论文已经报告的实验结果。

**本阶段的输出：** 低维 FEM 模型以及用于动力学学习的大规模仿真数据集。

# **六、阶段四 A：Transformer + PINN 动力学模型**

对应论文第 4.1 节、第 4.4 节。

获得大量仿真数据之后，作者并没有直接使用 SOFA 进行强化学习，而是先利用深度学习建立软体机器人的动力学模型。

这里包含两个不同的模型：正向动力学模型和逆向动力学模型。

## **6.1 正向动力学模型（Forward Dynamics）**

正向动力学模型需要解决的问题是：

> 已知机器人当前及过去的形态、驱动气压和外部载荷，预测机器人下一时刻将如何运动。

### **输入数据**

每个时刻的输入由三个部分组成：

\[ s_t=[X_S(t),P_S(t),\tau(t)] \]

其中，形态状态为 8 维，气压为 3 维，外力为 3 维，因此单时刻输入为 14 维。

由于软体机器人的运动与过去的状态有关，作者并不是只输入当前时刻的数据，而是输入一段时间序列：

\[ \chi_t=[s_{t-m-1},\ldots,s_t] \]

### **网络结构**

**历史时间序列输入**

历史形态、气压、外力

**Linear Projection**

线性投影至高维特征空间

#### **Transformer Encoder**

Multi-Head Self-Attention

Add & Norm

Feed Forward / MLP

Add & Norm

2 层注意力结构，每层 4 个注意力头

**隐空间特征** \(z_t\)

**PINN 物理信息神经网络**

输出下一时刻状态速度

**数据损失**

\(\mathcal L_T\)

与 SOFA 数据比较

**物理损失**

\(\mathcal L_P\)

计算动力学方程残差

**联合损失函数**

\(\mathcal L=\mathcal L_T+\lambda\mathcal L_P\)

该网络分为两个主要模块。

|模块|具体作用|
|---|---|
|Transformer Encoder|提取历史运动的时间序列特征|
|Multi-Head Self-Attention|学习不同时刻运动状态之间的关联|
|PINN|根据提取出的特征预测下一时刻状态速度，并引入物理约束|

### **损失函数设计**

普通神经网络通常只要求预测值接近真实标签，但作者还要求预测结果满足机器人的动力学方程。

第一项是数据损失：

\[ \mathcal L_T= \|\hat{\dot X}_S(t+1)-\dot X_S(t+1)\|^2 \]

第二项是物理残差损失：

\[ \mathcal L_P=\|\mathcal R_t\|^2 \]

其中动力学残差为：

\[ \begin{aligned} \mathcal R_t={}&M(\hat X_S)\hat{\ddot X}_S-P_S\\ &+F(\hat X_S,\hat{\dot X}_S)+H^T\lambda_c \end{aligned} \]

|符号|含义|
|---|---|
|\(M\)|来源于 FEM 模型的质量矩阵|
|\(P_S\)|压力产生的广义驱动力|
|\(F\)|内部弹性力及阻尼力|
|\(H^T\lambda_c\)|固定支撑及接触产生的约束力|

最终联合损失为：

\[ \boxed{ \mathcal L_{\mathrm{total}} =\mathcal L_T+\lambda\mathcal L_P } \]

损失权重由作者手动选取，用于平衡预测精度与物理一致性。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

这个方法的优势在于，模型不仅从大量仿真数据中学习运动规律，还受到物理方程约束，能够减少不符合物理规律的预测。

## **6.2 逆向动力学模型（Inverse Dynamics）**

逆向动力学解决的是相反的问题：

> 已知机器人当前形态和期望达到的运动速度，应该施加多大的气压？

|模型|输入|输出|
|---|---|---|
|正向动力学|历史形态、气压、外力|下一时刻状态速度|
|逆向动力学|当前形态、外力、目标速度|所需驱动气压|

作者使用另一个 MLP 实现逆向动力学模型：

\[ \hat P_S(t)= f_S^{\dagger} (X_S(t),\tau_{\mathrm{ext}}(t),\dot X_S(t+1)) \]

为了避免逆向模型给出不能实现目标运动的气压，作者设计了循环一致性损失（Cycle-consistency Loss）。

当前形态 + 期望运动速度 + 外力

逆向动力学 MLP

预测气压 \(\hat P_S\)

预训练的正向动力学模型

预测运动速度

与期望运动速度比较

计算循环一致性损失

最终损失函数为：

\[ \mathcal L_{\mathrm{inverse}} = \underbrace{\|\hat P_S-P_S\|^2}_{\text{气压预测损失}} + \beta \underbrace{\mathcal L_{\mathrm{cyc}}}_{\text{循环一致性损失}} \]

这个思路与你们之前讨论的正向模型和逆向模型联合学习存在一定联系：可以通过两个方向的映射相互约束，提高预测的一致性。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

# **七、阶段四 B：PyBullet 代理模型构建**

对应论文第 4.2 节、第 4.3 节。

## **7.1 为什么要构建代理模型？**

即使 SOFA 已经经过 POD 降阶，其运行效率仍然难以满足大规模强化学习的需求。

因此，作者使用 PyBullet 构建一个由刚性连杆、旋转关节和移动关节组成的简化模型，用它近似模拟连续软体机器人的运动。

根据论文 Figure 4 绘制的连续体到刚性关节代理模型的转换示意。

## **7.2 代理模型的具体构建方法**

作者不是直接凭经验设计刚性连杆结构，而是根据 SOFA 模型的有限元节点分布确定代理模型的几何尺寸和运动范围。

|步骤|具体方法|
|---|---|
|边界节点提取|从 FEM 模型的六层结构中提取外部边界节点|
|平面拟合|对各层节点进行回归平面拟合|
|几何分析|计算各层平均径向边界半径 \(R_i\)|
|尺寸确定|选取最小边界半径 \(R_{\min}\) 作为保守设计约束|
|结构设计|六个堆叠的平面刚性连杆|
|关节设计|每对相邻连杆之间设置两个旋转关节和一个移动关节|
|模型描述|使用 URDF 定义几何、质量分布和关节限制|
|物理仿真|导入 PyBullet|

两个旋转关节负责不同方向的弯曲，移动关节负责轴向伸缩。

## **7.3 使用 L-BFGS-B 建立两个仿真域的驱动映射**

现在有两个不同的仿真模型。

SOFA 的输入是气压：

\[ P_S=[P_1,P_2,P_3]^T \]

PyBullet 的输入则是关节角度和移动关节位移：

\[ \theta_P=[\theta_{x_i},\theta_{y_i},d_i,\ldots]^T \]

为了保证两个模型的运动状态一致，需要找到气压输入与代理模型关节配置的对应关系。

作者采用 **L-BFGS-B（带边界约束的有限内存拟牛顿优化算法）**，在关节运动限制内不断调整 PyBullet 的关节变量，使其末端位置接近 SOFA 的末端位置。

\[ \boxed{ \theta_P^*= \arg\min_{\theta_P} \|X_P(\theta_P)-X_S(P_S)\|_2 } \]

约束条件为：

\[ L_\theta\leq\theta_P\leq U_\theta \]

具体过程是：给 SOFA 一组气压，获得其目标 TCP 位置；再迭代调整 PyBullet 关节变量，计算末端位置误差，直至满足优化终止条件。

完成大量优化之后，便可以得到气压与最优关节配置之间的配对数据。

最后使用一个 MLP 学习：

\[ \boxed{\theta_P=f_{SP}(P_S)} \]

这样在后续运行中就不需要每次重新进行数值优化，而可以直接通过神经网络得到 PyBullet 的关节指令。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

## **7.4 代理模型及动力学模型的评价指标**

|验证对象|评价指标|平均误差 ± 标准差|
|---|---|---|
|SOFA → PyBullet 映射|旋转关节角度误差|0.32 ± 0.02°|
|SOFA → PyBullet 映射|移动关节位移误差|4.23 ± 0.06 mm|
|动力学学习及跨仿真迁移|位置预测误差|3.35 ± 0.43 mm|
|动力学学习及跨仿真迁移|速度预测误差|14.56 ± 4.38 mm/s|
|逆向动力学模型|气压预测误差|0.38 ± 0.05 kPa|
|逆向动力学模型|关节角度重建误差|0.17 ± 0.04°|

论文还比较了真实机器人、SOFA 模型和 PyBullet 代理模型的可达运动空间，结果显示 PyBullet 代理模型覆盖了真实实验中记录的可达位置。

由于代理模型存在关节自由度冗余，即使个别关节存在一定误差，末端位置仍然可能比较准确。因此，关节误差不能直接等同于末端位置误差。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

# **八、阶段五：强化学习控制策略训练**

对应论文第 5 节、第 6.2 节。

## **8.1 强化学习环境搭建**

作者将 PyBullet 代理模型封装为兼容 Gymnasium 的强化学习环境，并使用 Stable-Baselines3 等工具进行控制策略训练。

强化学习由状态（Observation）、动作（Action）和奖励（Reward）三个主要部分构成。

代理仿真环境与控制智能体之间的交互过程。

### **状态空间（Observation Space）**

\[ O_t= [\theta_P,\dot\theta_P,X_P,\dot X_P,\tau_{\mathrm{ext}}] \]

包括代理模型的关节状态、关节速度、末端状态、末端速度和外部接触力。

### **动作空间（Action Space）**

\[ a_t=\theta_P^{\mathrm{cmd}} \]

即智能体直接输出代理模型的连续关节控制指令。

### **奖励函数（Reward Function）**

作者将位置控制奖励和力控制奖励进行加权组合：

\[ R=\alpha R_q+(1-\alpha)R_F \]

其中：

\[ \delta_q=\|X_P-X_{\mathrm{ref}}\|_2 \]

表示位置跟踪误差，\(R_q\) 随位置误差增大而减小。

力控制奖励 \(R_F\) 则根据测量接触力与目标接触力的 RMSE 构建。

### **奖励权重分配原理**

位置控制权重 α

**0.50**

纯力控制

混合控制

纯位置控制

50%

50%

位置奖励

力奖励

\[ R=0.50R_q+0.50R_F \]

可拖动权重理解论文的多目标奖励函数，非论文各任务的实际权重配置。

## **8.2 使用的学习算法**

|算法|全称|类型|
|---|---|---|
|SAC|Soft Actor-Critic|离策略强化学习|
|PPO|Proximal Policy Optimization|同策略强化学习|
|BC|Behavior Cloning|监督式模仿学习|

严格来说，BC 属于模仿学习，不是传统强化学习算法。

作者比较不同算法的奖励收敛表现，并针对每项控制任务选择最终奖励最高的策略进行实验验证。

## **8.3 仿真环境运行参数**

|参数|论文设置|
|---|---|
|仿真平台|PyBullet|
|学习环境接口|Gymnasium|
|学习工具|Stable-Baselines3|
|代理模型仿真采样频率|超过 1000 Hz|
|每组配置执行步数|20 个控制步|
|学习任务|位置控制、力相关控制、位置与力混合控制|

采样频率、控制步数及真实系统控制带宽是不同概念，不能直接混为同一个仿真加速倍率。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

强化学习环境的详细设计见论文 Figure 5 及第 5 节，训练设置见第 6.2 节。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

# **九、阶段六：Sim2Real 迁移及真实实验验证**

## **9.1 Sim2Real 实现方法**

由于强化学习智能体训练时输出的是 PyBullet 模型的关节指令，而真实机器人采用的是气压驱动，所以不能直接将强化学习的输出应用到真实机器人。

作者通过前面建立的跨域映射，将关节指令转换成等效的 SOFA 气压指令，再转换为真实机器人的气压指令。

训练完成的控制策略

PyBullet 关节指令 \(\theta_P\)

跨域驱动转换 → SOFA 气压 \(P_S\)

真实气压指令 \(P_R\)

移动平均滤波（平滑气压指令）

MCU 控制真实机器人

运动捕捉与力传感器反馈

论文报告，模型推理循环的运行频率超过 300 Hz，但受真实气动系统硬件响应速度的限制，实际驱动带宽约为 2 Hz。

值得注意的是，论文给出了迁移过程中各驱动域之间的转换流程，但正文并未充分展开每个正向映射对应的逆向求解实现细节。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

## **9.2 三种主要验证任务**

**Task 1：轨迹跟踪**

让软体机器人末端跟踪预先定义的圆形和五角星形轨迹。

评价指标：末端位置跟踪误差。

**Task 2：外力作用下的变形估计**

对末端施加外部载荷，验证模型能否准确估计机器人受力后的变形位置。

评价指标：受力后末端位置预测误差。

**Task 3：位置与力混合控制**

在倾斜平面上沿椭圆形轨迹运动，同时维持目标法向接触力。

评价指标：位置跟踪误差及接触力误差。

其中 Task 2 在论文的任务设计中属于力相关控制任务，但最终实验表格主要评价的是外力引起的变形位置预测精度，而非独立的力跟踪误差。

## **9.3 最终 Sim2Real 实验结果**

|实验任务|PyBullet 仿真误差|真实机器人误差|
|---|---|---|
|圆形轨迹跟踪|1.02 ± 0.61 mm|3.38 ± 1.49 mm|
|五角星轨迹跟踪|1.24 ± 0.50 mm|6.79 ± 1.56 mm|
|外力变形估计|3.20 ± 0.52 mm|4.68 ± 1.77 mm|
|混合控制——位置|1.35 ± 0.43 mm|4.20 ± 1.22 mm|
|混合控制——力|0.55 ± 0.19 N|0.70 ± 0.16 N|

数据来源：论文 Table 2。

![Chart](data:image/png;base64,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)

■ PyBullet 仿真

■ 真实机器人

从实验结果可以看到，真实机器人的控制误差普遍高于仿真环境，说明即使经过材料标定、输入映射和动力学学习，仍然存在一定的 Sim2Real 差距。

作者认为剩余误差主要来源于未充分建模的接触迟滞、执行器延迟及材料摩擦等因素。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

## **9.4 泛化能力及鲁棒性验证**

除了上述三种实验，作者还进行了三个额外实验。

|实验|具体方法|评价结果|
|---|---|---|
|泛化能力实验|跟踪训练中未出现的非平面三维八字形轨迹|平均误差 5.34 ± 0.38 mm|
|抗干扰实验|在圆形轨迹跟踪时暂时断开一条气路，随后恢复|恢复供气后 5 s 内回归参考轨迹|
|系统带宽实验|逐步提高气压控制指令频率，测量位置误差|超过约 2 Hz 后误差显著增大|

#### **系统控制带宽验证结果**

误差明显增大前

# **13.8 mm**

超过约 2 Hz 后

# **63.9 mm**

这些实验说明，作者不仅验证了模型在已知任务上的精度，还验证了未知轨迹上的泛化能力、受到干扰后的恢复能力，以及真实硬件的性能上限。

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

Hong 等 - 2026 - Bridging High-Fidelity Simulations and Physics-Based Learning using a Surrogate Model for Soft Robot(1).pdf

# **十、整篇论文的技术方法汇总表**

这张表可以直接作为你们进行仿真方向文献调研时的技术路线总结。

|研究阶段|具体技术及算法|输入|输出|
|---|---|---|---|
|真实数据采集|气压扫描、光学运动捕捉、力传感器|三路气压、外部载荷|真实形态及运动数据|
|有限元建模|SOFA、FEM、四面体网格、超弹性模型|几何结构、材料参数、驱动条件|高保真有限元模型|
|物理参数校正|材料参数辨识|真实形态、仿真形态|校正后的材料参数|
|驱动输入校正|MLP、形态 RMSE|真实气压|等效仿真气压|
|仿真数据生成|随机气压及外力驱动|仿真驱动输入|大规模 FEM 数据集|
|模型降阶|MOR、POD、SVD|有限元节点位移快照|低维形变模式|
|正向动力学学习|Transformer、PINN|历史形态、驱动、外力|下一时刻状态速度|
|逆向动力学学习|MLP、循环一致性损失|当前形态、目标速度、外力|所需驱动气压|
|代理模型构建|边界节点提取、平面拟合、URDF|FEM 几何及运动范围|PyBullet 代理模型|
|跨仿真域映射|L-BFGS-B、MLP|SOFA 气压|PyBullet 关节变量|
|控制策略训练|Gymnasium、SAC、PPO、BC|机器人状态、奖励|控制策略|
|Sim2Real 迁移|驱动映射、移动平均滤波|学习得到的控制指令|真实机器人运动|
|实验验证|轨迹跟踪、外力加载、混合控制|目标位置及作用力|控制精度及鲁棒性|

# **十一、整篇论文的评价体系汇总**

我认为这篇论文的评价体系很值得学习，因为它不是只在最后验证算法的效果，而是在多个研究阶段分别进行评价。

## **11.1 分阶段评价指标**

|评价层次|评价目的|评价指标|
|---|---|---|
|第一层：Real–SOFA|验证有限元模型是否符合真实情况|可达空间、位置、速度、弧长、姿态、曲率误差|
|第二层：输入映射|验证真实驱动与仿真驱动的转换精度|气压映射误差|
|第三层：动力学学习|验证神经网络是否学会运动规律|位置预测误差、速度预测误差|
|第四层：SOFA–PyBullet|验证两个仿真域之间的一致性|关节角度、移动关节位移误差、可达空间|
|第五层：逆动力学|验证能否准确预测所需驱动|气压预测误差、关节角度重建误差|
|第六层：控制策略|验证机器人能否完成控制任务|位置跟踪误差、接触力误差、训练奖励|
|第七层：泛化性|验证未见过的任务|未见轨迹跟踪误差|
|第八层：鲁棒性|验证外界干扰下的表现|受干扰后的恢复能力|
|第九层：系统性能|验证运行效率及硬件极限|仿真采样频率、推理频率、真实控制带宽|

## **11.2 最核心的定量结果**

Real–SOFA 末端位置误差

# **1.40 mm**

有限元模型精度

真实气压映射误差

# **0.13 kPa**

MLP 输入标定精度

动力学位置预测误差

# **3.35 mm**

学习模型预测精度

逆动力学气压预测误差

# **0.38 kPa**

驱动预测精度

仿真动力学训练样本

# **约 200 万**

数据集规模

PyBullet 代理仿真采样频率

# **>1000 Hz**

快速仿真能力

# **十二、论文的主要创新点及不足**

## **12.1 主要创新点**

|创新点|具体内容|
|---|---|
|多域仿真框架|连接真实机器人、SOFA 高保真模型和 PyBullet 快速仿真模型|
|数据驱动的有限元标定|通过真实运动捕捉数据优化材料参数，并通过 MLP 校正气压输入|
|物理信息动力学学习|将 Transformer 时序特征提取与 PINN 物理约束结合|
|基于有限元数据的代理模型|利用 FEM 边界节点、几何分析和运动范围设计刚性关节代理模型|
|跨仿真域映射|利用数值优化与 MLP 实现不同驱动空间的转换|
|零样本策略迁移|在代理仿真环境训练控制策略，再迁移至真实机器人执行任务|

这篇论文最核心的创新并不是单独使用 Transformer、POD 或 PINN，这些技术本身都有已有研究，而是将它们组合成一套能够兼顾**仿真保真度、计算效率及真实控制效果**的研究框架。

## **12.2 论文的不足**

|不足|具体分析|
|---|---|
|真实数据采集量较大|使用了 5000 组真实气压配置，并未证明极少量真实数据就足以完成标定|
|局部形态验证不足|主要验证末端位置及全局形态参数，没有充分评价每个波纹褶皱的局部变形|
|校正前后对比不足|正文没有完整报告校正前后的误差变化|
|POD 评价不够充分|正文没有详细报告不同模态数对应的重建误差|
|代理模型存在简化误差|刚性连杆不能完整描述软体结构的分布式弹性和局部接触形变|
|动力学存在未建模因素|接触迟滞、材料摩擦、驱动延迟等仍会产生 Sim2Real 差距|
|真实系统速度受限|虽然仿真和模型推理速度较快，但真实气动系统带宽仅约 2 Hz|

前四项主要是从论文报告的实验和评价体系中分析出的不足；后三项与论文讨论部分提出的局限性相对应。

# **十三、对我们波纹管形态感知项目的借鉴意义**

结合我们目前的多通道电容传感、绳驱波纹管、双目视觉、SOFA 仿真及 POD 形态重建方案，我认为不需要完整复现这篇论文的技术路线，而应该有选择地借鉴。

## **13.1 技术方法借鉴优先级**

|论文技术|推荐程度|对我们项目的作用|
|---|---|---|
|真实形态数据采集|★★★★★|为有限元模型标定提供真实数据|
|SOFA 有限元建模|★★★★★|生成丰富的波纹管形态|
|材料参数校正|★★★★★|减少仿真形态与真实形态的差异|
|绳索位移输入映射|★★★★☆|补偿真实与仿真驱动之间的系统偏差|
|随机驱动生成数据|★★★★★|扩大形态数据集规模|
|POD 降阶|★★★★★|提取低维形态特征，用于形态重建|
|正逆向模型联合学习|★★★★☆|可以借鉴其循环一致性约束|
|Transformer|★★★☆☆|适用于动态形态感知和时序信息学习|
|PINN|★★★☆☆|可以引入形态或力学物理约束|
|PyBullet 代理模型|★☆☆☆☆|当前形态感知任务没有明显必要|
|强化学习|★☆☆☆☆|当前研究目标不是控制策略学习|

## **13.2 推荐我们采用的技术路线**

第一阶段 · 真实数据

**绳驱波纹管实验平台**

电机收卷位移 + 双目视觉标记点 + 多通道电容

第二阶段 · Real-to-Sim

**SOFA 高保真模型标定**

超弹性模型 + 绳索位移约束 + 材料参数校正

评价：对应三维点误差、局部褶皱角度误差、弧长误差

第三阶段 · Simulation

**大规模形态仿真数据集构建**

随机绳索位移组合、不同弯曲方向及伸缩状态

评价：形态覆盖范围、分布多样性、仿真有效性

第四阶段 · Shape Representation

**POD 低维形态表达**

SVD 分解、主要形变模式、POD 系数

评价：累计能量贡献率、形态重建 RMSE

第五阶段 · Sim2Real Learning

**仿真形态与真实电容数据联合学习**

形态—电容映射或共享形态隐空间、少量真实数据校正

评价：不同真实数据量下的模型精度

第六阶段 · Real-world Validation

**真实波纹管三维形态重建**

多通道电容 → 形态系数 → 三维形态

评价：整体重建误差、局部角度误差、泛化性、鲁棒性

## **13.3 我们应该重点设计的评价指标**

这篇论文已经提供了一部分评价方法，但我们的研究目标与它不同。

它的最终目标是控制机器人的末端运动，而我们的最终目标是根据电容传感器重建整个波纹管的形态。因此，我们应该特别强调局部和整体的形态准确性。

|实验阶段|推荐评价指标|评价目的|
|---|---|---|
|SOFA 模型标定|标定前后对应标记点 RMSE|验证校正是否有效|
|SOFA 模型标定|末端位置误差|验证整体运动准确性|
|SOFA 模型标定|各褶皱夹角 MAE、RMSE|验证电容相关局部形变|
|SOFA 模型标定|弧长、局部伸长量误差|验证轴向形变|
|仿真数据集|可达空间覆盖率|验证数据覆盖范围|
|仿真数据集|POD 特征空间分布|验证形态多样性|
|POD 降维|累计能量贡献率|确定保留模态数量|
|POD 降维|三维节点重建 RMSE|验证低维表达能力|
|Sim2Real 学习|纯真实训练与仿真辅助训练对比|验证仿真数据的实际价值|
|少样本学习|不同真实训练数据量对应的误差|验证减少真实实验的能力|
|形态感知|整体三维形态重建 RMSE|验证最终感知精度|
|泛化实验|未见形态和未见驱动轨迹误差|验证泛化能力|
|鲁棒性实验|电容噪声、迟滞、重复实验误差|验证真实应用稳定性|
|实时性能|模型推理时间、重建频率|验证实时感知能力|

特别是少样本学习实验，可以设置以下对照组。

|实验组|训练方式|实验目的|
|---|---|---|
|A|仅使用少量真实数据|建立基准模型|
|B|未标定仿真数据 + 少量真实数据|验证原始仿真数据的作用|
|C|标定后的仿真数据 + 少量真实数据|验证 Real-to-Sim 标定的作用|
|D|标定仿真数据 + Sim2Real 学习方法|验证所提出方法的作用|
|E|大量真实数据训练|作为真实数据充足情况下的参考基准|

这里有一个必要的前提：仿真数据必须具有可用于电容形态感知学习的输入信息，或者能够通过形态隐空间预训练等方法间接参与训练。SOFA 本身只提供力学形变数据，并不会直接产生真实的电容测量值。

# **十四、建议重点精读的论文内容**

|阅读优先级|章节或图表|重点学习内容|
|---|---|---|
|★★★★★|Figure 1|整体 Real–Sim–Sim–Real 研究框架|
|★★★★★|Section 3.1–3.2、Figure 2|SOFA 建模、真实数据标定|
|★★★★★|Section 3.3|POD 降阶与形变数据处理|
|★★★★★|Section 6.2|真实与仿真数据集构建方法|
|★★★★★|Section 7.1、Figure 7、Table 1|仿真有效性评价指标|
|★★★★★|Supporting Information Section 1–4|真实数据采集、材料校正、POD、输入映射的具体实现|
|★★★★☆|Section 4.1|Transformer 与 PINN 联合学习|
|★★★★☆|Section 4.4|正逆向模型及循环一致性损失|
|★★☆☆☆|Section 4.2–4.3|PyBullet 代理模型及数值优化|
|★★☆☆☆|Section 5–7|强化学习及控制策略验证|

**总结来说，这篇论文对我们项目最有价值的部分是：**

\[ \boxed{ \text{真实数据} \rightarrow \text{仿真校正} \rightarrow \text{大规模仿真数据} \rightarrow \text{POD 降维} \rightarrow \text{数据驱动学习} } \]

我们可以继承这套研究框架，但将后半部分的代理模型与强化学习替换成多通道电容形态感知、少样本 Sim2Real 学习及三维形态重建。

这样既有已有文献作为技术路线的支撑，又能形成与这篇论文不同的研究目标和创新点。尤其是**局部褶皱形态标定、仿真形态数据辅助电容感知学习，以及减少真实标注数据需求**，值得作为我们后续实验的重点。