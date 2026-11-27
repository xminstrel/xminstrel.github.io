# **一、论文的核心研究思路**

**论文：** Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencoder

**作者：** Chaeree Park, Hyunkyu Park, Jung Kim（韩国科学技术院 KAIST）

**期刊：** _Soft Robotics_, 2025, 12(2), 213–227

**DOI：** [10.1089/soro.2024.0025](https://doi.org/10.1089/soro.2024.0025?utm_source=chatgpt.com)

**研究方向：** 软体机器人形态感知、SOFA 有限元仿真、Sim-to-Real、无监督域适应、双自编码器（Dual AE）。

这篇论文与你们目前的波纹管电容传感与三维形态重建项目非常相关。它解决的核心问题是：**如何利用仿真生成大量具有形态标签的传感器数据，再利用少量不带形态标签的真实传感器数据完成域适应，最终实现真实软体机器人的形态重建。**

作者并没有追求让仿真传感器与真实传感器的输出完全一致，也没有主要依靠真实数据反复校正 SOFA 的物理参数，而是通过深度学习在潜在特征空间（Latent Space）中消除仿真与现实之间的差异。

论文主要完成了两个任务：

- **形态重建（Shape Estimation）：** 根据五通道传感器数据和驱动气压，预测机器人表面 123 个节点的三维坐标。
    
- **碰撞检测（Collision Detection）：** 根据传感器信号的异常变化，判断软体机器人是否与外界障碍物发生碰撞。
    

其中，第一个任务是你们目前最值得参考的部分。

# **二、技术路线**

## **2.1 整体技术路线**

**仿真域 Sim**

SOFA 降阶有限元模型

虚拟传感器建模

五通道电阻 + 气压

123 个节点三维坐标

**真实域 Real**

实体气动软体机器人

EGaIn 液态金属传感器

五通道电阻 + 气压

视觉形态数据用于验证

仿真编码器

\(E_{Sim}\)

真实编码器

\(E_{Real}\)

**Dual AE 潜在特征对齐**

\(Z_{Sim}\approx Z_{Real}\)

消除仿真与真实传感器之间的域差异

拼接气压数据 P

**形态估计网络**

# **369 维**

123 个节点 × XYZ 坐标

三维形态重建

**传感器解码器**

## **重构误差**

比较重构与原始传感器信号

碰撞异常检测

根据原文 Fig. 1、Fig. 5 整理的技术路线示意图。

整个技术路线可以分为五个阶段。

## **2.2 第一阶段：建立实体软体机器人及其仿真模型**

作者选择了一种多步态气动软体机器人（Multigait Soft Robot）作为研究对象，机器人具有四条腿和一个中央躯干，共五个独立驱动气腔，并在每个气腔上布置一个 EGaIn 液态金属柔性应变传感器。

|项目|具体方案|
|---|---|
|机器人结构|四腿式多步态软体机器人|
|驱动方式|五通道独立气压驱动|
|气腔材料|Ecoflex 00-50|
|底部材料|PDMS（Sylgard 184）|
|传感器|EGaIn 液态金属柔性电阻传感器|
|传感器数量|5 个|
|机器人长度|16.8 cm|
|仿真平台|SOFA|
|仿真方法|降阶有限元模型（Reduced-order FEM）|

作者直接采用了已有的开源多步态软体机器人降阶模型，而不是从零开始建立完整的高精度有限元模型。采用模型降阶的主要目的是降低计算成本，提高仿真数据生成效率。

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

## **2.3 第二阶段：建立仿真传感器模型**

这一部分非常重要，因为 SOFA 本身可以计算软体机器人的变形，但是不会直接输出真实柔性传感器的电阻值。

作者在 SOFA 模型中，沿真实液态金属传感器的布置路径选择相应的网格节点，然后根据节点变形计算传感器路径长度的变化，最终利用电阻物理模型得到仿真传感器信号。

根据 Pouillet 定律和材料变形关系，论文采用如下电阻变化模型：

\[ R=R_0\left[\left(1+\frac{\Delta l}{l_0}\right)^2-1\right] \]

其中：

|参数|含义|
|---|---|
|\(R_0\)|初始电阻|
|\(l_0\)|传感器初始长度|
|\(\Delta l\)|传感器长度变化量|
|\(R\)|公式计算得到的电阻变化信号|

原文将左侧记为 \(R\)，但从公式在初始状态下取零来看，它实际表达的是相对于初始状态的电阻变化。

有限元节点

传感器路径

SOFA 节点坐标

计算传感器长度变化

电阻物理模型

**生成仿真电阻数据**

因此，作者实际上采用了两级仿真：

1. **力学仿真：** 利用 SOFA 获取软体机器人变形后的节点坐标。
    
2. **传感器仿真：** 利用节点坐标和传感器物理模型计算电阻变化。
    

这与你们利用 SOFA 获取波纹管几何形态，再根据电极之间的夹角、距离等参数计算电容的思路基本一致。

## **2.4 第三阶段：分析仿真数据与真实数据的差异**

作者将相同驱动条件下的仿真传感器数据和真实传感器数据进行了对比（原文 Fig. 3）。

仿真电阻与气压相关系数

# **0.9791**

真实电阻与气压相关系数

# **0.8295**

仿真与真实电阻平均相对误差

# **205%**

结果表明，仿真数据与真实数据虽然具有相似的变化趋势，但是具体数值存在非常大的差异。真实传感器还表现出更复杂的迟滞及动态响应特性。

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

仿真信号

真实信号

原理示意图，说明变化趋势相似但幅值、响应速度存在差异，并非原文实验曲线。

这说明即使有限元模型能够生成具有一定合理性的形态数据，也不能保证仿真传感器的数据能够直接替代真实传感器数据。

因此，作者引入了 Dual AE 来解决这一问题。

## **2.5 第四阶段：利用 Dual AE 实现无监督域适应**

这是整篇论文最核心的创新点。

### **（1）为什么使用两个自编码器？**

普通的 Autoencoder（AE，自编码器）包含两个部分：

- Encoder（编码器）：将原始数据转换成潜在特征。
    
- Decoder（解码器）：根据潜在特征还原原始数据。
    

由于仿真传感器和真实传感器具有不同的数据分布，作者分别为两个数据域设计了基于 LSTM 的自编码器，再通过损失函数约束两个编码器输出的潜在特征尽可能接近。

根据原文 Fig. 5(b) 绘制。两个编码器分别学习不同数据域的特征，通过差异损失约束潜在特征对齐。

这里使用 LSTM 而不是普通 MLP，主要是为了处理软体传感器的时序特性，例如材料迟滞、响应延迟以及历史变形状态对当前传感器输出的影响。

### **（2）第一训练阶段：潜在特征对齐**

将五通道仿真传感器数据和真实传感器数据分别输入对应的编码器：

\[ Z_{Sim}=E_{Sim}(X_{Sim}) \]

\[ Z_{Real}=E_{Real}(X_{Real}) \]

输入与输出的特征维度均为 5。

随后，将潜在特征与五通道气压数据拼接，输入各自的解码器，重构原始传感器数据：

\[ \hat X_{Sim}=D_{Sim}(Z_{Sim}\oplus P) \]

\[ \hat X_{Real}=D_{Real}(Z_{Real}\oplus P) \]

训练过程中设置三项损失。

|损失函数|作用|
|---|---|
|仿真信号重构损失|保证仿真特征保留原始传感器信息|
|真实信号重构损失|保证真实特征保留原始传感器信息|
|潜在特征差异损失|使仿真特征与真实特征尽可能接近|

总损失函数为：

\[ L_{DA}=L_{ReconR}+L_{ReconS}+L_{Diff} \]

其中最关键的是潜在特征差异损失：

\[ L_{Diff}=\|Z_{Sim}-Z_{Real}\|_2 \]

经过训练后，即使真实电阻和仿真电阻的数值存在较大差异，只要它们在匹配驱动工况下具有相近的运动特征，就有可能被映射到相近的潜在空间。

**这里的“无监督”是指域适应不需要真实形态标签，而不是完全不需要真实数据。** 作者仍然利用了相同驱动条件下采集的仿真和真实传感器序列进行特征对齐。因此，这也不是完全不配对的数据迁移方法。

### **（3）第二训练阶段：利用仿真数据训练形态估计网络**

作者建立了另一个形态估计网络 \(K\)，输入为仿真编码器输出的五维潜在特征和五维气压数据，输出为机器人 123 个表面节点的三维坐标。

\[ \hat{\boldsymbol k} =K(E_{Sim}(X_{Sim})\oplus P) \]

# **5 维**

潜在特征

## **+**

# **5 维**

气压数据

形态估计神经网络 K

# **369 维输出**

\(\left[x_1,y_1,z_1,\ldots,x_{123},y_{123},z_{123}\right]\)直接预测离散网格节点坐标，形成机器人三维形态表示。

形态估计损失函数为：

\[ L_{kine}=\|\boldsymbol k_t-\hat{\boldsymbol k}\| \]

其中，\(\boldsymbol k_t\) 是 SOFA 仿真直接输出的真实节点坐标标签。

训练时，形态估计网络与仿真编码器共同更新，使潜在特征不仅能够实现域对齐，还能够有效表征机器人形态。

作者将上述两个训练阶段按照 **5∶1 的比例交替训练**，而不是将域适应模型完全训练结束后永久冻结。

值得注意的是，**这篇论文没有使用 PCC 进行形态重建，而是直接通过神经网络预测离散节点三维坐标。**

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

### **（4）将形态估计网络迁移至真实机器人**

训练完成后，不再需要 SOFA 实时计算，而是将真实传感器数据输入真实编码器，并将其输出与真实气压数据拼接，输入已经在仿真域训练好的形态估计网络：

\[ \hat{\boldsymbol k}_{Real} =K(E_{Real}(X_{Real})\oplus P) \]

**训练阶段**

仿真传感器数据

仿真编码器

仿真潜在特征

**真实部署阶段**

真实传感器数据

真实编码器

真实潜在特征

同一个形态估计网络 K

利用 SOFA 形态标签完成训练

**预测三维形态**

这就是论文实现 Sim-to-Real 迁移的完整过程。

## **2.6 第五阶段：利用重构误差实现碰撞检测**

作者在训练 Dual AE 的重构任务时，只使用没有障碍物情况下的数据，使自编码器学习机器人正常运动时的传感器变化规律。

当机器人发生碰撞时，气腔变形受到阻碍，在同样气压下，传感器输出会低于正常情况下的输出，从而产生较大的重构误差。

解码器重构信号

实际传感器信号

碰撞检测原理示意，非原文实测数据。

对于重构式异常检测方法，作者只计算重构值高于输入值时的误差，并将五通道误差相加。根据误差阈值判断是否发生碰撞，同时考虑真实传感器噪声和软体机器人响应延迟。

这使得同一个 Dual AE 网络既可以完成域适应，又可以实现异常检测。

# **三、实验方案**

这篇文章的实验方案可以分为实体实验、仿真实验、模型训练实验和模型验证实验四个部分。

## **3.1 真实数据采集实验**

作者搭建了一个完整的软体机器人驱动与测量平台，对机器人施加不同的气压驱动，同时采集传感器数据和形态数据。

### **实验设备**

|设备|用途|
|---|---|
|五个比例压力调节阀（Festo VPPM）|独立控制五个气腔|
|NI myRIO-1900|驱动控制与数据采集|
|五个 EGaIn 柔性应变传感器|测量电阻变化|
|分压测量电路|获取传感器电阻信号|
|四台 OptiTrack Prime 41 相机|三维运动捕捉|
|13 个光学标记点|测量机器人三维形态|
|SEN-14727 力传感器|测量机器人与障碍墙的接触力|
|1.1 m × 1.1 m 实验场地|提供机器人运动空间|

13 个光学标记点中，四条腿各布置 3 个，中央躯干布置 1 个。

需要特别注意，**力传感器是为了获取碰撞检测的真实标签，并不是形态估计网络的必要输入。** 形态估计网络的输入为电阻潜在特征和驱动气压。

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

### **设计三种运动工况**

**工况一：随机运动（Random Action）**

对五个气腔独立施加随机气压，每隔 0.5 s 改变一次气压，单组实验持续 5 min。目的是产生丰富的机器人变形状态，用于域适应及形态学习。

**工况二：正常爬行（Crawling）**

通过七个预先设计的驱动步骤实现规律性爬行。依次对后腿、躯干、前腿充气，再按照同样顺序放气，每步持续 0.5 s。

**工况三：受阻爬行（Obstructed Crawling）**

在机器人运动路径上设置障碍墙，保持爬行驱动序列，记录受到外部约束时的形态、传感器变化和接触力，用于形态重建及碰撞检测。

三种运动工况示意，根据原文 Fig. 4(c) 整理。

### **实际采集的数据**

|数据类型|数据维度|用途|
|---|---|---|
|柔性传感器电阻|5 维|域适应、形态感知|
|实测气压|5 维|仿真驱动输入、网络输入|
|光学标记点三维坐标|13 × 3 维|真实形态验证|
|障碍墙接触力|接触力信号|碰撞标签生成|

原始采样频率为 100 Hz，随后进行低通滤波，并降采样到 10 Hz。

作者共采集了 6 组无障碍真实数据和 1 组受阻爬行真实数据。训练时使用其中 5 组、每组 5 min 的随机运动数据。

因此，用于训练与验证域适应的真实随机运动序列共计 25 分钟，按照 10 Hz 计算，约为 15000 个时间采样点。

但是这些采样点具有时间相关性，不能直接理解为 15000 个相互独立的形态样本。

## **3.2 仿真数据集构建实验**

这一部分是你们整理仿真实验技术路线时最需要关注的。

### **具体构建过程**

01

**获取真实驱动序列**

记录五通道实际测量气压 P(t)，而非只记录理想设定值。

02

**输入 SOFA 模型**

采用与真实实验一致的气压驱动条件和运动方案。

03

**求解软体机器人变形**

仿真时间步长设置为 0.02 s，并限制每个时间步的气压变化速率。

04

**提取形态标签**

导出 123 个机器人表面节点的 XYZ 坐标。

05

**生成虚拟传感器数据**

根据传感器路径节点的长度变化计算五通道仿真电阻。

06

**生成碰撞标签**

利用仿真模型中的接触反力判断碰撞情况。

07

**构建时序数据集**

组织传感器、驱动气压、三维节点坐标及接触反力数据。

这里作者为了让仿真运动更加接近真实运动，使用了两种处理方式：

第一，在无障碍运动中，直接将真实实验测得的气压输入 SOFA 模型，保证两个数据域的驱动条件尽可能一致。

第二，在仿真中限制气压变化速率，使气压逐渐达到设定值，而不是瞬间从一个压力跳变至另一个压力，从而模拟真实气动系统的响应过程。

这属于一种**驱动输入层面的 Real-to-Sim 匹配**，但并不是通过真实形态误差反演材料参数的系统辨识过程。

### **仿真与真实数据集的组成**

|数据集|真实域|仿真域|
|---|---|---|
|无障碍运动|6 组|6 组|
|受阻爬行|1 组|11 组|
|用于训练与验证的随机运动|5 组|5 组|
|用于训练与验证的受阻爬行|不使用|10 组|
|形态标签|13 个视觉标记点|123 个有限元节点|

在形态估计任务中，仿真数据包含比真实视觉数据更加密集的三维节点信息。这也是作者采用仿真的一个重要原因。

真实运动捕捉

# **13 个**

稀疏三维标记点

SOFA 有限元模型

# **123 个**

更密集的表面节点

仿真数据集中，每个时刻的样本可以表示为：

\[ D_{Sim}(t)= \{X_{Sim}(t),P(t),\boldsymbol k(t),F(t)\} \]

其中：

- \(X_{Sim}(t)\)：五通道仿真电阻。
    
- \(P(t)\)：五通道驱动气压。
    
- \(\boldsymbol k(t)\)：123 个节点的三维坐标。
    
- \(F(t)\)：仿真接触反力。
    

真实数据采集及仿真数据集构建过程详见原文 Data Collection 部分。

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

## **3.3 深度学习训练实验**

|训练参数|设置|
|---|---|
|自编码器结构|LSTM-based Dual AE|
|传感器输入维度|5|
|潜在空间维度|5|
|气压数据维度|5|
|形态估计输出维度|369|
|优化器|Adam|
|域适应模型初始学习率|0.0004|
|形态估计模型初始学习率|0.001|
|Weight Decay|\(10^{-6}\)|
|数据预处理|归一化|
|两阶段交替训练比例|5∶1|
|早停策略|验证损失连续 100 个 epoch 呈增长趋势时停止|
|重复训练次数|5 次，采用不同随机种子|

作者分别使用随机运动数据和受阻爬行数据进行训练与验证划分，并且对每种模型使用不同随机种子重复训练，以提高结果的可靠性。

## **3.4 对比实验与消融实验**

作者并不是只验证 Dual AE 能否实现形态重建，而是设置了多种对比方法来验证所提出方法的有效性。

|对比方法|主要目的|
|---|---|
|Sim-Only Vanilla LSTM|验证仅用仿真数据训练能否直接迁移|
|Real-to-Sim Vanilla LSTM|验证有监督的真实传感器到仿真形态映射|
|CoDATS|对比基于 CNN 的时间序列域适应方法|
|R-DANN|对比基于循环网络的对抗式域适应方法|
|DSN|对比域分离网络|
|Single AE|验证是否有必要使用两个独立自编码器|
|Dual AE (w/out P)|验证解码器中引入气压信息的必要性|
|Dual AE|本文完整方法|

其中 Single AE 和 Dual AE (w/out P)可以视为两组重要的消融对比实验，分别研究双编码器结构和解码器气压条件的贡献。

此外，作者通过改变驱动时间间隔和实验环境进行了额外的泛化性实验，具体结果位于 Supplementary Section S6，当前上传的论文正文未包含该部分详细数据。

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

# **四、评价指标及验证方法**

这篇论文的评价体系主要分为四个层次：

|评价层次|评价方法|验证目的|
|---|---|---|
|仿真传感器有效性|相关系数、平均相对误差、迟滞曲线|仿真是否具有合理的传感器响应|
|形态重建准确性|三维节点 MAE、真实标记点高度误差|模型能否准确预测机器人形态|
|Sim-to-Real 有效性|跨域预测误差、t-SNE 特征可视化|仿真训练的模型能否迁移至真实域|
|碰撞检测有效性|Precision、Recall、F1、Accuracy|模型能否识别异常变形|

## **4.1 仿真传感器数据的有效性验证**

### **相关系数（Correlation Coefficient）**

相关系数用于衡量两个变量之间的线性相关程度。常见的 Pearson 相关系数定义为：

\[ r=\frac{\sum_{i=1}^{n}(x_i-\bar x)(y_i-\bar y)} {\sqrt{\sum_{i=1}^{n}(x_i-\bar x)^2 \sum_{i=1}^{n}(y_i-\bar y)^2}} \]

原文报告的相关系数如下：

仿真传感器与气压

**0.9791**

真实传感器与气压

**0.8295**

相关系数越接近 1，表示正线性相关性越强。

这说明仿真与真实传感器均对驱动气压具有明显的响应关系。

但需要注意，作者这里计算的是**各自的传感器数据与气压之间的相关系数**，并非仿真传感器与真实传感器之间的直接相关系数，因此不能单独用来证明 Sim-to-Real 的一致性。

### **平均相对误差（Mean Relative Error）**

平均相对误差一般可以表示为：

\[ MRE=\frac{1}{N}\sum_{i=1}^{N} \left|\frac{x_i^{Sim}-x_i^{Real}} {x_i^{Real}}\right|\times100\% \]

原文报告仿真与真实传感器的平均相对误差达到 205%，但没有在正文中明确给出该指标的具体计算公式及零值处理方式。

这个结果说明仿真传感器仍然具有很大的数值偏差。作者正是利用这个结果来说明进行域适应的必要性，而不是用它证明仿真已经足够精确。

此外，原文 Fig. 3 还对比了仿真与真实传感器的时序信号和气压—传感器迟滞曲线，用于定性分析传感器响应差异。

## **4.2 形态重建精度评价**

作者采用了两种形态验证方式。

### **方法一：利用 SOFA 节点坐标作为形态标签**

将网络预测的 123 个节点的三维坐标与 SOFA 输出的节点坐标进行对比，计算 3000 个时间步内的平均绝对误差（MAE）。

按坐标分量计算 MAE 的一种常见形式为：

\[ MAE= \frac{1}{3TN} \sum_{t=1}^{T}\sum_{i=1}^{N} \sum_{d=1}^{3} |\hat k_{t,i,d}-k_{t,i,d}| \]

其中，\(T=3000\)，\(N=123\)。原文正文未进一步说明表 2 中 MAE 的具体汇总细节及数值单位，因此这里的公式用于解释指标原理。

论文 Table 2 的部分实验结果如下：

|模型|仿真随机运动|仿真受阻爬行|真实传感器随机运动|
|---|---|---|---|
|Sim-Only LSTM|624 ± 43|230 ± 15|2390 ± 183|
|Real-to-Sim LSTM|—|—|631 ± 41|
|CoDATS|978 ± 172|1141 ± 129|1315 ± 454|
|R-DANN|778 ± 190|1227 ± 153|843 ± 163|
|DSN|745 ± 65|796 ± 25|745 ± 65|
|Single AE|710 ± 65|289 ± 42|713 ± 63|
|Dual AE (w/out P)|747 ± 185|295 ± 88|774 ± 176|
|Dual AE|780 ± 34|324 ± 59|782 ± 36|

注：表格保留原文 Table 2 的数值尺度，不擅自转换成毫米。

### **真实传感器输入下的形态预测误差**

随机运动工况，越低越好（原文 Table 2）

Sim-Only LSTM

2390

CoDATS

1315

R-DANN

843

Dual AE

782

Dual AE (w/out P)

774

DSN

745

Single AE

713

Real-to-Sim LSTM

631

采用 Dual AE 后，相对于直接迁移仿真模型，误差下降约 67.3%。

可以看到，直接利用仿真数据训练的 LSTM 虽然在仿真域中表现良好，但是迁移到真实传感器上之后误差显著增大。

Dual AE 使真实传感器输入下的形态估计误差由 2390 降低至 782，而且真实域与仿真域的随机运动误差十分接近。

这证明了域适应的有效性。不过，这里的随机运动评价仍然是利用对应仿真形态标签进行比较，不能完全等同于真实物理形态重建精度。

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

### **方法二：利用真实视觉数据验证形态重建**

由于真实机器人只有 13 个光学标记点，无法直接获取完整的 123 个节点的真实三维坐标，而且受阻爬行时仿真与真实形态无法保证完全对应，因此作者进一步采用真实光学标记点进行验证。

具体做法是从 13 个标记点中选择位于各气腔中部、变形较明显的 5 个标记点，将真实视觉测量得到的标记点高度与网络预测的相应有限元节点高度进行比较。

真实测量位置

模型预测位置

真实标记点与预测节点的高度误差验证原理示意。

论文 Table 3 给出了真实形态误差：

|模型|随机运动（mm）|受阻爬行（mm）|
|---|---|---|
|Sim-Only LSTM|2.12 ± 0.082|2.14 ± 0.193|
|Real-to-Sim LSTM|1.69 ± 0.020|1.91 ± 0.123|
|CoDATS|1.81 ± 0.182|1.99 ± 0.067|
|R-DANN|1.79 ± 0.061|2.03 ± 0.098|
|DSN|1.70 ± 0.014|1.92 ± 0.004|
|Single AE|1.70 ± 0.004|1.92 ± 0.011|
|Dual AE (w/out P)|**1.65 ± 0.015**|**1.81 ± 0.009**|
|Dual AE|1.68 ± 0.001|1.87 ± 0.049|

![Chart](data:image/png;base64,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)

■ 随机运动

■ 受阻爬行

这组实验比单纯使用仿真形态标签更加重要，因为它真正利用真实机器人形态验证了模型的预测能力。

但是，该实验主要验证了稀疏标记点对应位置的高度误差，并不能证明完整机器人表面的所有三维坐标均达到了这一精度。

另外，Dual AE 并不是所有形态重建实验中精度最高的方法。不在解码器中加入气压的 Dual AE 变体，实际上获得了更低的形态误差。完整版 Dual AE 的优势主要体现在兼顾形态估计和碰撞检测两个任务。

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

## **4.3 域适应效果评价：t-SNE 特征可视化**

除了比较最终的形态预测误差，作者还希望直接验证 Dual AE 是否缩小了仿真数据与真实数据之间的分布差异。

因此，作者使用 t-SNE（t-distributed Stochastic Neighbor Embedding）将高维特征投影到二维空间进行可视化。

**域适应前**

仿真域与真实域存在明显分布差异

**Dual AE 域适应后**

潜在特征分布更加接近

仿真域

真实域

根据原文 Fig. 10 表达的现象绘制的原理示意，非原始 t-SNE 数据。

原文 Fig. 10 比较了原始传感器数据、DSN、R-DANN 以及 Dual AE 提取的潜在特征。

结果显示，Dual AE 处理后仿真与真实数据的特征分布在二维投影中具有较明显的重叠，而 DSN 和 R-DANN 仍然存在一定的特征分离现象。

这从特征空间的角度支持了 Dual AE 实现域适应的有效性。

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

不过，t-SNE 属于定性可视化方法，并不是严格的分布距离度量。原文没有进一步采用 MMD、Wasserstein Distance 等指标定量评价两个数据域的分布距离。

## **4.4 碰撞检测精度评价**

作者通过真实实验中的力传感器和仿真中的接触反力生成碰撞标签，并采用混淆矩阵计算相关评价指标。

真实 / 预测

发生碰撞

未发生碰撞

发生碰撞

## **TP**

正确检出

## **FN**

漏检

未发生碰撞

## **FP**

误检

## **TN**

正确排除

由于软体机器人存在响应延迟，论文将当前或下一判定步内正确检测到的碰撞都计入 TP。

使用的四项评价指标如下：

|指标|计算公式|含义|
|---|---|---|
|Precision|\(\frac{TP}{TP+FP}\)|预测发生碰撞时有多少是真的|
|Recall|\(\frac{TP}{TP+FN}\)|实际碰撞中有多少被检测出来|
|F1-score|\(\frac{2PR}{P+R}\)|综合衡量准确检出和漏检情况|
|Accuracy|\(\frac{TP+TN}{TP+TN+FP+FN}\)|总体分类正确率|

### **碰撞检测实验结果**

**仿真受阻爬行**

Dual AE

# **100%**

Accuracy

# **1.000**

F1-score

**真实受阻爬行**

Dual AE

# **80.7%**

Accuracy

# **0.321**

F1-score

|方法|仿真 F1|真实 F1|平均 F1|平均 Accuracy|
|---|---|---|---|---|
|DSN|0.336|**0.387**|0.504|87.9%|
|Single AE|0.706|0.201|0.466|90.6%|
|Dual AE (w/out P)|0.930|0.169|0.555|94.1%|
|Dual AE|**1.000**|0.321|**0.668**|**95.2%**|

平均指标采用原文 Table 4 的统计结果，其中平均 Accuracy 包含随机运动和受阻爬行场景。

实验结果表明，Dual AE 具有较好的综合表现，但真实碰撞检测的 F1-score 只有 0.321，仍然存在明显的误检和漏检问题。

作者认为其原因主要在于真实传感器存在噪声和响应延迟，以及潜在特征对齐过程可能将部分微小的异常变化平滑掉。

这也说明，即使完成了 Sim-to-Real 域适应，模型在真实环境中的异常检测仍然比仿真困难。

Park 等 - 2025 - Unsupervised Sim-to-Real Adaptation of Soft Robot Proprioception Using a Dual Cross-Modal Autoencode(1).pdf

# **五、这篇论文是如何验证仿真有效、仿真数据集可靠的？**

这是我认为你们在文献调研中需要单独提炼的内容。

作者采用的主要是**基于下游任务的间接验证**，而不是全面的有限元模型精度验证。

**第一层：物理响应验证**

比较驱动响应、传感器时序曲线及迟滞特性

**第二层：仿真数据可学习性验证**

利用仿真数据训练形态估计网络，并计算仿真形态预测 MAE

**第三层：仿真数据可迁移性验证**

通过 Dual AE 进行特征对齐，比较迁移前后的真实域预测误差

**第四层：真实任务有效性验证**

利用真实光学标记点与接触力标签验证最终预测结果

这篇论文的逻辑不是证明仿真与现实完全一致，而是证明：

**即使仿真与真实传感器存在较大的数值差异，仿真数据依然能够通过适当的域适应方法，为真实机器人的形态感知提供有效的训练数据。**

当然，这篇论文的仿真验证也有一定的局限性。

|验证内容|原文是否完成|
|---|---|
|仿真与真实传感器响应趋势比较|已完成|
|仿真与真实传感器数值误差比较|已完成|
|利用仿真数据训练形态感知模型|已完成|
|域适应前后真实预测误差比较|已完成|
|真实标记点形态验证|已完成|
|潜在特征分布可视化|已完成|
|SOFA 材料参数系统辨识|正文未详细报告|
|SOFA 形态与真实形态的独立三维误差验证|正文未系统报告|
|网格收敛性与时间步长收敛性分析|正文未详细报告|
|仿真数据集形态覆盖率评价|未进行系统定量评价|
|不同真实样本数量下的数据效率对比|正文未详细报告|

因此，在写你们自己的仿真实验方案时，可以参考其下游任务验证方法，但仍然需要增加对 SOFA 力学模型本身和仿真数据集丰富程度的独立验证。

# **六、对我们波纹管电容传感项目的借鉴意义**

结合你们目前考虑的 SOFA 波纹管仿真、多通道电容传感、绳驱变形、Dual AE 和 POD 形态重建方案，这篇论文实际上可以提供一条比较完整的参考路线。

## **6.1 我们的实验方案与论文的对应关系**

|研究环节|Park 等人的方案|我们可以采用的方案|
|---|---|---|
|研究对象|多步态软体机器人|软体波纹管|
|驱动方式|气压驱动|电机绳索驱动|
|驱动输入|五通道气压|绳索位移量|
|传感器|液态金属电阻传感器|非平行板电容传感器|
|力学仿真|SOFA 降阶 FEM|SOFA 波纹管 FEM|
|传感器仿真|长度—电阻物理模型|电极几何—电容模型|
|真实形态测量|OptiTrack 运动捕捉|双目立体视觉|
|域适应|LSTM Dual AE|Dual AE 或其他域适应网络|
|形态表示|123 个节点 XYZ 坐标|中心线离散点或 POD 系数|
|形态评价|节点 MAE、标记点高度误差|三维点误差、中心线 RMSE 等|

## **6.2 可以参考的技术路线**

**仿真实验** 绳索位移序列

SOFA 波纹管变形

提取电极角度、距离及中心线节点

电容物理模型

仿真电容 + 形态标签

**真实实验** 电机控制绳索位移

波纹管实际变形

多通道电容采集

双目视觉采集

真实电容 + 验证标签

**Dual AE 无监督域适应**

仿真电容与真实电容特征对齐

潜在特征 + 绳索位移量

**形态估计网络**

方案 A

**直接预测三维节点**

方案 B

**预测 POD 降阶系数**

**波纹管三维形态重建与真实视觉验证**

这里有一个重要的借鉴点：论文中的气压是一个已知的驱动状态变量，而不是作者必须预测的对象。因此，你们完全可以考虑将绳索位移量作为额外的网络输入，与电容潜在特征共同用于预测波纹管形态。

但需要通过消融实验验证，防止模型过度依赖绳索位移量而忽略电容传感器的信息。同时，绳索位移与气压的物理作用并不相同，SOFA 中的绳驱边界条件仍需单独设计和验证。

## **6.3 建议我们增加的评价指标**

以下是针对你们项目的建议，并非原文已经采用的全部指标。

|评价对象|推荐指标|
|---|---|
|SOFA 力学仿真准确性|真实与仿真中心线 RMSE、末端位置误差、弯曲角误差|
|仿真传感器准确性|电容 MAE、RMSE、Pearson 相关系数|
|仿真数据集丰富程度|曲率分布、弯曲方向分布、形态空间覆盖率|
|仿真数据集有效性|仅真实训练、仅仿真训练、仿真+真实训练的对比|
|域适应效果|t-SNE、MMD、迁移前后真实测试误差|
|三维形态重建精度|节点欧氏距离误差、中心线 RMSE、最大误差|
|POD 降阶效果|累积能量贡献率、POD 重建误差|
|数据效率|不同真实数据量下的形态重建误差|
|模型泛化能力|未见过的弯曲姿态、驱动轨迹、运动速度测试|

尤其建议你们增加真实数据量的对比实验，例如分别使用 5%、10%、25%、50%和 100%的真实训练数据，比较引入仿真数据与域适应前后的重建精度。这样可以更加直接地证明仿真数据是否减少了真实实验的数据采集成本。

# **七、技术路线、实验方案、评价指标的文字总结**

以下三段可以直接整理到你们的文献调研文档中。

## **1. 技术路线**

Park 等（2025）提出了一种基于双跨模态自编码器（Dual Cross-Modal Autoencoder）的软体机器人无监督 Sim-to-Real 域适应方法。首先，利用 SOFA 建立多步态气动软体机器人的降阶有限元模型，并沿柔性液态金属传感器的布置路径提取网格节点，根据节点间的路径长度变化及电阻物理模型生成仿真传感器数据，同时获取机器人表面 123 个节点的三维坐标作为形态标签。随后，在相同或相近的驱动条件下采集真实传感器数据，构建两个基于 LSTM 的自编码器，分别对仿真域和真实域的传感器数据进行特征提取，通过传感器重构损失和潜在特征差异损失实现两个数据域在潜在空间中的对齐。在此基础上，将仿真传感器潜在特征与驱动气压拼接，利用仿真形态标签训练形态估计网络，并通过两个训练阶段的交替优化实现域适应与形态学习。最终，将真实传感器数据输入真实编码器，利用共享形态估计网络实现真实机器人的三维形态重建，并通过自编码器重构误差实现外部碰撞检测。

## **2. 实验方案**

该研究以具有五个独立驱动气腔的多步态气动软体机器人为实验对象，在每个气腔布置 EGaIn 液态金属柔性应变传感器，利用五个比例压力调节阀进行独立气压驱动，通过四台 OptiTrack 相机和 13 个光学标记点获取机器人真实形态，并利用力传感器测量机器人与障碍物之间的接触力。实验设计随机运动、正常爬行和受阻爬行三种工况，其中随机运动采用每隔 0.5 s 改变一次五通道气压输入的方式生成丰富的机器人变形状态，单组实验持续 5 min。真实数据以 100 Hz 采集，经低通滤波后降采样至 10 Hz。在仿真实验中，采用 0.02 s 的仿真时间步长，将真实测量气压及相应驱动协议输入 SOFA 模型，并通过限制气压变化速率模拟真实气动系统响应，获得仿真传感器数据、驱动气压、123 个节点的三维坐标及接触反力。研究共获得 6 组无障碍真实数据、1 组受阻爬行真实数据、6 组无障碍仿真数据和 11 组受阻爬行仿真数据，其中采用真实与仿真随机运动数据进行域适应训练，并利用仿真随机运动和受阻爬行数据训练形态估计模型，同时设置多种基线方法和消融实验验证模型性能。

## **3. 评价方法与评价指标**

该研究从仿真传感器响应、形态重建精度、域适应效果和碰撞检测性能四个方面进行评价。首先，通过传感器与驱动气压的相关系数、仿真与真实传感器的平均相对误差以及迟滞曲线对比分析仿真传感器响应的合理性与域间差异。其次，采用平均绝对误差（MAE）评价网络预测的 123 个三维节点坐标与 SOFA 仿真标签之间的误差，并通过真实机器人光学标记点与对应预测节点的高度误差验证实际形态重建精度，完整 Dual AE 模型在真实随机运动和受阻爬行工况下分别取得 1.68 mm 和 1.87 mm 的形态误差。此外，采用 t-SNE 对仿真与真实传感器潜在特征进行降维可视化，并通过对比直接迁移、单自编码器、对抗式域适应等方法的形态预测误差验证域适应的有效性。最后，利用接触力生成碰撞标签，采用 Precision、Recall、F1-score 及 Accuracy 评价异常检测性能。整体实验表明，尽管仿真传感器与真实传感器存在显著数值偏差，仿真数据仍可通过潜在特征域适应有效支持真实机器人的形态感知任务。

**总体评价：** 这篇论文非常适合作为你们研究中“仿真数据集构建—真实数据采集—Sim-to-Real 域适应—形态重建”的核心参考文献。它最值得借鉴的地方是将力学仿真、传感器物理模型和数据驱动域适应结合起来，使仿真数据不必在传感器数值层面完全复现现实，也能够发挥训练价值。但它没有充分验证仿真模型本身的三维几何精度和数据集形态覆盖率，这两方面可以作为你们后续实验方案的补充与改进方向。