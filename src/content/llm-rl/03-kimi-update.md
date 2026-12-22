---
title: "Deriving the Kimi K1.5 Update"
slug: "kimi-k1.5"
summary: "Where does the mean reward come from in the Kimi K1.5 policy gradient?"
description: "A step-by-step derivation of the Kimi K1.5 policy update, from the KL penalty to the mean reward approximation."
date: 2025-03-31
updated: 2026-04-20
---

The starting point is Section 2.3.2 of the [Kimi K1.5 technical report](https://arxiv.org/abs/2501.12599). I follow the paper’s notation so you can compare each step with the original equations.

<figure>
  <img src="/images/llm-rl/kimi-update/kimi-k1.5-report.png" alt="The objective and policy update in Section 2.3.2 of the Kimi K1.5 technical report" width="1284" height="1032">
</figure>

## 1. Objective Function

Given a reference model $\pi_{\theta_i}$, the goal is to find a new model $\pi_\theta$ that maximizes the reward from the reward model. A KL term is included here, and $\tau$ controls the tradeoff between exploration and exploitation.

There are two expectations in the objective:

1. $\mathbb{E}_{x, y^*}$ means: on average, over a given question $x$ and its corresponding ground-truth answer $y^*$, ...

2. $\mathbb{E}_{(y, z)\sim \pi_\theta}$ means: on average, over the response $y$ and the long CoT $z$ sampled by the new model under the given question, ...

The objective can be interpreted as follows:

- On average, for a given question and its corresponding ground truth, the answer $y$ sampled by the new model should achieve as high a reward as possible under the reward model, while the new model should not deviate too much from the reference model.

## 2. Closed-Form Solution

The objective above has a closed-form solution. More precisely, it is $\pi_\theta$ that has a closed-form solution, not $\theta$ itself. The derivation uses the method of Lagrange multipliers.

First, we can ignore the outer expectation in the objective. In practice, we simply average the objective over the training dataset $\mathcal{D}$. The objective can therefore be simplified as:

$$
\max_{\theta}\ \mathbb{E}_{(y,z)\sim\pi_\theta}\big[r(x,y,y^*)\big]
-\tau\,\mathrm{KL}\big(\pi_\theta(x)\,\|\,\pi_{\theta_i}(x)\big)
$$ {#eq-rl-objective}

Here, the KL divergence is:

$$
\begin{aligned}
  &\mathrm{KL}\big(\pi_\theta(x)\,\|\,\pi_{\theta_i}(x)\big) \\
  &\quad = \sum_{y,z}\pi_\theta(y,z\mid x)\log\frac{\pi_\theta(y,z\mid x)}{\pi_{\theta_i}(y,z\mid x)} \\
  &\quad = \mathbb{E}_{(y,z)\sim\pi_\theta}
\left[
\log\frac{\pi_\theta(y,z\mid x)}{\pi_{\theta_i}(y,z\mid x)}
\right]
\end{aligned}
$$ {#eq-kl-definition}

So the objective can be rewritten as:

$$
\max_{\theta}\
\mathbb{E}_{(y,z)\sim\pi_\theta}
\left[
r(x,y,y^*)-\tau\log\frac{\pi_\theta(y,z\mid x)}{\pi_{\theta_i}(y,z\mid x)}
\right]
$$ {#eq-objective-rewritten}

Next we construct the Lagrangian. The key point is to notice the following constraint:

$$
\sum_{y,z}\pi_\theta(y,z\mid x)=1
$$ {#eq-policy-normalization}

That is, for a given question, if we enumerate all possible long CoT sequences $z$ together with all responses $y$, their probabilities must sum to 1.

Therefore, by the method of Lagrange multipliers, we combine the objective and the constraint into the following Lagrangian:

$$
\begin{aligned}
  &\mathcal{L}(\pi_\theta,\lambda) = \sum_{y,z}\pi_\theta(y,z\mid x) \\
  &\quad{}\times\left(r(x,y,y^*)-\tau\log\frac{\pi_\theta(y,z\mid x)}{\pi_{\theta_i}(y,z\mid x)}
\right) \\
  &\quad{}+ \lambda
\left(
1-\sum_{y,z}\pi_\theta(y,z\mid x)
\right)
\end{aligned}
$$ {#eq-lagrangian reflow}

To solve the problem, we differentiate the Lagrangian with respect to $\pi_\theta$ and set the derivative to zero.

There is one subtle point here. When we talk about $\pi_\theta$, it is tied to one specific pair $(y_0,z_0)$. So when taking the derivative, among the sum over all $(y,z)$, we only care about the term where $(y,z)=(y_0,z_0)$. The derivatives of all other terms are zero. Therefore,

$$
\begin{aligned}
  \frac{\partial \mathcal{L}}{\partial \pi_\theta} &= \left(
r-\tau\log\frac{\pi_\theta}{\pi_{\theta_i}}
\right)
+
\pi_\theta\left(-\frac{\tau}{\pi_\theta}\right)
-\lambda \\
  &= r-\tau\log\frac{\pi_\theta}{\pi_{\theta_i}}-\tau-\lambda
\end{aligned}
$$ {#eq-lagrangian-derivative}

Setting the derivative to zero, that is,

$$
\frac{\partial \mathcal{L}}{\partial \pi_\theta}=0
$$ {#eq-stationary-condition}

we obtain:

$$
r-\tau\log\frac{\pi_\theta}{\pi_{\theta_i}}-\tau-\lambda=0
$$ {#eq-stationary-expanded}

$$
\frac{r}{\tau}-\log\frac{\pi_\theta}{\pi_{\theta_i}}-1-\frac{\lambda}{\tau}=0
$$ {#eq-stationary-divided-by-tau}

$$
\log \pi_\theta
=
\frac{r}{\tau}+\log \pi_{\theta_i}-1-\frac{\lambda}{\tau}
$$ {#eq-log-policy-solution}

$$
\pi_\theta
=
\pi_{\theta_i}\cdot \exp(r/\tau)\cdot \exp(-1-\lambda/\tau)
$$ {#eq-policy-solution-unnormalized}

The last term above is a constant, so this can be written as:

$$
\pi_\theta
=
C\cdot \pi_{\theta_i}\cdot \exp(r/\tau)
$$ {#eq-policy-solution-with-c}

At this point, we already have the approximate form of the solution for $\pi_\theta$, except that we do not yet know the constant $C$. But from the normalization constraint that probabilities must sum to 1, we have:

$$
\sum_{y',z'} C\cdot \pi_{\theta_i}\cdot \exp(r/\tau)=1
$$ {#eq-normalization-with-c}

so

$$
C
=
\frac{1}{\sum_{y',z'}\pi_{\theta_i}\cdot \exp(r/\tau)}
$$ {#eq-c-definition}

Putting everything together, we obtain:

$$
\pi_\theta
=
\frac{\pi_{\theta_i}\cdot \exp(r/\tau)}
{\sum_{y',z'}\pi_{\theta_i}\cdot \exp(r/\tau)}
$$ {#eq-policy-solution-fraction}

Returning to the full notation, this becomes:

$$
\begin{aligned}
  &\pi_\theta(y,z\mid x) \\
  &\quad = \frac{
\pi_{\theta_i}(y,z\mid x)\cdot \exp\big(r(x,y,y^*)/\tau\big)
}{
\sum_{y',z'}\pi_{\theta_i}(y',z'\mid x)\cdot \exp\big(r(x,y',y^*)/\tau\big)
} \\
  &\quad = \pi_{\theta_i}(y,z\mid x)\cdot \exp\big(r(x,y,y^*)/\tau\big)/Z
\end{aligned}
$$ {#eq-policy-solution-final}

So we recover exactly the same formula as in the original paper.

## 3. Surrogate Loss

Since the optimal policy has a closed-form expression, we can use that identity to construct a surrogate objective. Concretely, we move all terms to one side, square the residual, and define a new objective that minimizes the mean squared error:

$$
\begin{aligned}
  &L(\theta) = \mathbb{E}_{(x,y^*)\sim\mathcal{D}} \Biggl[ \mathbb{E}_{(y,z)\sim\pi_{\theta_i}} \Biggl[ \\
  &\quad\left(r(x,y,y^*)-\tau\log Z-\tau\log\frac{\pi_\theta(y,z\mid x)}{\pi_{\theta_i}(y,z\mid x)} \right)^2 \Biggr] \Biggr]
\end{aligned}
$$ {#eq-surrogate-loss reflow}

## 4. Computing $\tau \log Z$ and Its Approximation

Originally, computing $Z$ requires summing over all possible $(y', z' \mid x)$. In practice, however, we simply sample $k$ candidate answers.

At the same time, we can show that the mean reward under the reward model, denoted by $\bar r$, is a good approximation to $\tau \log Z$, because:

$$
\tau \log Z \to \mathbb{E}_{(y,z)\sim\pi_{\theta_i}}[r(x,y,y^*)]
\qquad \text{as } \tau \to \infty
$$ {#eq-tau-log-z-limit}

The proof is based on Taylor expansion followed by taking the limit.

We start from:

$$
Z = \sum_{y',z'} \pi_{\theta_i}(y', z' \mid x)\,
\exp\!\left(\frac{r(x,y',y^*)}{\tau}\right)
$$ {#eq-z-definition}

Now notice that when $\tau$ goes to infinity,

$$
\exp\!\left(\frac{r}{\tau}\right) \approx 1 + \frac{r}{\tau}
$$ {#eq-exp-taylor-approx}

This comes from the Taylor expansion of $f(x)=e^x$ at $x=0$:

$$
e^x = 1 + x + \frac{x^2}{2!} + \frac{x^3}{3!} + \cdots
$$ {#eq-exp-taylor-series}

so when $x$ is small, we have $e^x \approx 1+x$.

Therefore,

$$
\begin{aligned}
  Z &\approx
\sum_{y',z'} \pi_{\theta_i}(y', z' \mid x)
\left(1 + \frac{r(x,y',y^*)}{\tau}\right) \\
  &= 1 + \frac{1}{\tau}
\sum_{y',z'} \pi_{\theta_i}(y', z' \mid x)\, r(x,y',y^*)
\end{aligned}
$$ {#eq-z-approximation}

Hence,

$$
\log Z
\approx
\log\left(
1 + \frac{1}{\tau}
\sum_{y',z'} \pi_{\theta_i}(y', z' \mid x)\, r(x,y',y^*)
\right)
$$ {#eq-log-z-approximation-step}

Next, consider the Taylor expansion of $f(x)=\log(1+x)$ at $x=0$:

$$
\log(1+x)=x-\frac{x^2}{2}+\frac{x^3}{3}-\frac{x^4}{4}+\cdots
$$ {#eq-log1p-taylor-series}

so when $x$ is small, we have $\log(1+x)\approx x$. Therefore,

$$
\log Z
\approx
\frac{1}{\tau}
\sum_{y',z'} \pi_{\theta_i}(y', z' \mid x)\, r(x,y',y^*)
$$ {#eq-log-z-approximation}

Multiplying both sides by $\tau$, we obtain

$$
\begin{aligned}
  \tau \log Z &\approx \sum_{y',z'} \pi_{\theta_i}(y', z' \mid x)\, r(x,y',y^*) \\
  &= \sum_{y,z} \pi_{\theta_i}(y, z \mid x)\, r(x,y,y^*) \\
  &= \mathbb{E}_{(y,z)\sim\pi_{\theta_i}}[r(x,y,y^*)]
\end{aligned}
$$ {#eq-tau-log-z-mean-reward}

So $\tau \log Z$ can be approximated by the expected reward under the reference policy, and in practice this is often further approximated by the empirical mean of sampled rewards.

## 5. Gradient Used for Optimization

The surrogate loss derived above is:

$$
\begin{aligned}
  &L(\theta) = \mathbb{E}_{(x,y^*)\sim\mathcal D} \Biggl[ \mathbb{E}_{(y,z)\sim\pi_{\theta_i}} \Biggl[ \\
  &\quad\left(r(x,y,y^*)-\tau\log Z-\tau\log\frac{\pi_\theta(y,z\mid x)}{\pi_{\theta_i}(y,z\mid x)} \right)^2 \Biggr] \Biggr]
\end{aligned}
$$ {#eq-surrogate-loss-repeated reflow}

Based on the previous section, we first replace $\tau \log Z$ with $\bar r$:

$$
\begin{aligned}
  &L(\theta) = \mathbb{E}_{(x,y^*)\sim\mathcal D} \Biggl[ \mathbb{E}_{(y,z)\sim\pi_{\theta_i}} \Biggl[ \\
  &\quad\left(r(x,y,y^*)-\bar r-\tau\log\frac{\pi_\theta(y,z\mid x)}{\pi_{\theta_i}(y,z\mid x)} \right)^2 \Biggr] \Biggr]
\end{aligned}
$$ {#eq-surrogate-loss-with-rbar reflow}

We still do not need to focus on the outer expectation, because in practice we simply average the objective over the dataset $\mathcal D$. So for a fixed problem $x$, we define

$$
\begin{aligned}
  &L_x(\theta) = \mathbb{E}_{(y,z)\sim\pi_{\theta_i}} \Biggl[ \\
  &\quad\left(r(x,y,y^*)-\bar r-\tau\log\frac{\pi_\theta(y,z\mid x)}{\pi_{\theta_i}(y,z\mid x)} \right)^2 \Biggr]
\end{aligned}
$$ {#eq-lx-definition reflow}

For the inner expectation, in practice we sample $k$ answers from $\pi_{\theta_i}$. Therefore,

$$
\begin{aligned}
  &L_x(\theta) = \frac{1}{k}\sum_{j=1}^{k} \Biggl[ \\
  &\quad\left(r(x,y_j,y^*)-\bar r-\tau\log\frac{\pi_\theta(y_j,z_j\mid x)}{\pi_{\theta_i}(y_j,z_j\mid x)} \right)^2 \Biggr]
\end{aligned}
$$ {#eq-lx-sampled reflow}

Now we want the gradient with respect to $\theta$ rather than the gradient with respect to $\pi_\theta$. Then

$$
\begin{aligned}
  &\frac{\partial L_x(\theta)}{\partial \theta} = \frac{1}{k}\sum_{j=1}^{k}\Biggl[ \\
  &\quad 2\left( r(x,y_j,y^*)-\bar r-\tau\log\frac{\pi_\theta(y_j,z_j\mid x)}{\pi_{\theta_i}(y_j,z_j\mid x)}\right) \\
  &\quad{}\times \left( -\tau \nabla_\theta \log \pi_\theta(y_j,z_j\mid x) \right) \Biggr]
\end{aligned}
$$ {#eq-lx-gradient-step1 reflow}

$$
\begin{aligned}
  &= -2\tau \cdot \frac{1}{k}\sum_{j=1}^{k}\Biggl[ \\
  &\quad \left( r(x,y_j,y^*)-\bar r-\tau\log\frac{\pi_\theta(y_j,z_j\mid x)}{\pi_{\theta_i}(y_j,z_j\mid x)}\right) \\
  &\quad{}\times \nabla_\theta \log \pi_\theta(y_j,z_j\mid x) \Biggr]
\end{aligned}
$$ {#eq-lx-gradient-step2 reflow}

$$
\begin{aligned}
  &= -2\tau \cdot \frac{1}{k}\sum_{j=1}^{k}\Biggl[ \\
  &\quad (r(x,y_j,y^*)-\bar r)\,\nabla_\theta \log \pi_\theta(y_j,z_j\mid x) \\
  &\quad{}- \tau \log\frac{\pi_\theta(y_j,z_j\mid x)}{\pi_{\theta_i}(y_j,z_j\mid x)} \cdot \nabla_\theta \log \pi_\theta(y_j,z_j\mid x) \Biggr]
\end{aligned}
$$ {#eq-lx-gradient-step3 reflow}

$$
\begin{aligned}
  &= -2\tau \cdot \frac{1}{k}\sum_{j=1}^{k}\Biggl[ \\
  &\quad (r(x,y_j,y^*)-\bar r)\,\nabla_\theta \log \pi_\theta(y_j,z_j\mid x) \\
  &\quad{}- \frac{\tau}{2}\nabla_\theta \left( \log\frac{\pi_\theta(y_j,z_j\mid x)}{\pi_{\theta_i}(y_j,z_j\mid x)} \right)^2 \Biggr]
\end{aligned}
$$ {#eq-lx-gradient-final reflow}

At this point, we obtain a gradient expression very close to Equation (3) in the paper. The only difference is the extra constant factor $-2\tau$ in front. This may look serious, especially because the sign is reversed. One possibility is that the derivation here is wrong. At the same time, this differentiation step is fairly simple, and since the discrepancy is only a constant factor and a sign, I am more inclined to think that the authors did not consider it important to write out the constant factor explicitly. Its effect can be absorbed into the learning rate. Also, in actual implementation, the authors already know whether they should do gradient ascent or gradient descent. The paper only needs to present the core computational part, which is sufficient for the purpose of the paper. So it is likely that the constant term was omitted.

## 6. Connection to Policy Gradient

In my view, the optimization method used in K1.5 can be placed within the broader framework of policy gradient. For background, see my note [Policy Gradients, PPO and GRPO](/llm-rl/policy-gradient-ppo-grpo/).

According to OpenAI’s [*Vanilla Policy Gradient Algorithm*](https://spinningup.openai.com/en/latest/algorithms/vpg.html), the core idea is to compute the gradient of the policy and then update the parameters:

$$
\hat g_k
=
\frac{1}{|D_k|}
\sum_{\tau \in D_k}
\sum_{t=0}^{T}
\nabla_\theta \log \pi_\theta(a_t \mid s_t)\big|_{\theta_k}\,\hat A_t
$$ {#eq-vpg-gradient}

Here, the advantage $A$ is defined as the expected return of an action minus an average return that does not depend on the action, that is, a baseline:

$$
A^\pi(s,a)=Q^\pi(s,a)-V^\pi(s)
$$ {#eq-advantage-definition}

So the core mathematical form of policy gradient is:

$$
\nabla_\theta \log \pi_\theta \cdot (r-\text{baseline})
$$ {#eq-policy-gradient-core}

The core part of the K1.5 gradient has exactly the same structure:

$$
\nabla_\theta \log \pi_\theta \cdot (r-\bar r)
$$ {#eq-k1-gradient-core}

This is exactly what the K1.5 authors mean when they write that *this gradient resembles the policy gradient, using the mean of the sampled rewards as the baseline*.

The difference is that the sampled data comes from the reference policy, so it can be prepared offline in advance or generated in a batch, rather than being strictly on-policy. In addition, the gradient also contains a regularization term:

$$
\frac{\tau}{2}\nabla_\theta
\left(
\log\frac{\pi_\theta(y_j,z_j\mid x)}{\pi_{\theta_i}(y_j,z_j\mid x)}
\right)^2
$$ {#eq-k1-regularizer}
