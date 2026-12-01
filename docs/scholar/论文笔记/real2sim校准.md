# Evolutionary Inverse Material Identification: Bespoke Characterization of Soft Materials Using a Metaheuristic Algorithm

1. 计算真实与仿真之间的距离
选截面标定中心点，将真实与仿真形态之间的差异转化成一组距离数据
$$
d_{ij}=\min_k\left\|
\mathbf{x}_{ij}^{sim}-\mathbf{x}_{ik}^{real}
\right\|_2
$$

2. 建立优化目标函数

![](assets/real2sim校准-1.png)




3. CMA-ES
![](assets/real2sim校准.png)

没有用机器学习的办法



**流程**
![](assets/real2sim校准-2.png)


![](assets/real2sim校准-8.png)


--- 

想法：

可以借鉴一下这个方法，稍微改变一下，我们的工况就是不同的收绳量，然后在一个收绳量下计算标定点的误差，然后建立优化目标函数

力学传感器有必要加么


还有一个问题是，如果把中性线或者弧长或者截面中心点来作为优化目标函数，是不是可能总体形态是好的，但是局部的波纹管褶皱夹角模拟出来有差别


sofa 有哪些参数

建模的话可以就用超弹性的模型，相关研究也有


![](assets/real2sim校准-3.png)


python 有包括 sofa 和 cma 这个搜索的算法库


![](assets/real2sim校准-4.png)

![](assets/real2sim校准-5.png)


优化参数还有一些算法：

![](assets/real2sim校准-7.png)



# Finite Element Analysis-Based Soft Robotic Modeling: Simulating a Soft Actuator in SOFA


讲解如何使用 SOFA 对绳驱软体机器人进行有限元仿真的教程型论文。

具体涉及软体执行器有限元模型建立、材料力学性质赋予、绳索驱动、弯曲变形、与刚性物体接触以及仿真数据提取






# 开源？

![](assets/real2sim校准-6.png)

https://github.com/SofaDefrost/SoftRobots.DesignOptimization


----
# 绳驱 Performance enhancement of the soft robotic segment for a trunk-like arm

绳驱动方式
**Performance enhancement of the soft robotic segment for a trunk-like arm**
https://www.frontiersin.org/journals/robotics-and-ai/articles/10.3389/frobt.2023.1210217/full


![](assets/real2sim校准-9.png)