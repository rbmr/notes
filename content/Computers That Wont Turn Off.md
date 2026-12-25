---
title: Computers That Won't Turn Off
description: I turned a pile of old computers into a homelab. Getting them to do work was easy. Getting them to turn off took ten weeks.
tags:
  - projects
cssclasses:
  - essay
---

I have a pile of old computers. There is a desktop I used to play games on, an even older one that hadn't been touched in over eight years, a few laptops, and a Chromebook. All of them still work, and none of them were doing anything.

They are now my homelab, which is a fancy word for computers at home that you treat like servers. I expected most of the effort to go into what runs on them. Instead it went into just being able to turn them on and off from a distance reliably.

## Why I Wanted One

It started with my laptop. I had things I wanted to keep running for hours or days, and a laptop is a bad place for that. It gets closed, it gets carried around, and sometimes I just want to turn it off. I also run a lot of benchmarks, mostly for a Wordle solver that got out of hand (TODO: add link to the article when it's finished). A benchmark is only worth something if nothing else is running, so while one was busy I basically couldn't use my own computer.

The third reason is AI agents. If you let an agent work on its own for days, it has to be able to run commands without asking you every time. I would rather not have it do that on the machine that has all my files on it. On a separate computer, the worst it can do is break a computer that I was going to wipe anyway.

The normal solution to all of this is to rent a server. That works fine, but a server with a decent amount of memory costs money every month, and one with a GPU costs a lot of money every month. The old computers were already paid for. They only use a meaningful amount of electricity while they are on, and some of them even have a GPU, although an RTX 2060 and a GTX 1050 Ti won't impress anyone these days.

It also seemed like a good way to maybe learn a few things. Through work I had already become familiar with cloud services (specifically Azure), containerization, networking, and whatnot, but everything else is hidden from you. I hoped to learn a bit more about this.

## The Setup

### One PC, Cut Into Pieces

My initial attempt began somewhere in June 2026, when I installed Proxmox on my old "gaming" PC. Proxmox lets you divide one computer into several virtual machines, each of which thinks it is a computer of its own. In the end, four things had to share that one PC:

1. **The benchmarks.** A virtual machine that did nothing else, so that the measurements wouldn't be disturbed.
2. **The AI agent.** A small virtual machine where it could think and write code.
3. **The access layer.** A virtual machine meant to sit between the agent and everything else. The agent would only be able to talk to this VM, and it would decide what the agent was allowed to do. If you give those rights to the agent directly, it will likely end up with more permissions than it needs.
4. **Proxmox itself.** The layer that kept the other three apart.

This worked fine, but the PC was simply too small for it. It has 8 cores (16 threads) and 32 GB of memory, and that isn't a lot to divide by four. The benchmarks, which needed the most, got only half of it.

### More Machines, Fewer Layers

I needed more compute, and I still had the other old computers lying around. So I installed Ubuntu Server on all of them, and connected them one by one.

With more than one machine, I started to wonder what I still needed Proxmox for. Virtual machines are a good way to keep things apart when you only have one computer, but now I had several, and those are already separate. If I want to keep things apart within one machine, a container is enough for my use cases, and it takes a lot less memory than a complete virtual machine. So in October I removed Proxmox and installed Ubuntu Server on the PC as well, which left me with even more compute.

The only thing that still needs a computer to itself is a benchmark. When I want to run one, I mark a machine as reserved, and nothing else runs on it until the benchmark is done. I expect the results to be more stable this way too, because virtual machines and containers on the same computer still share the same processor and memory even if you try to logically separate them.

And if one of the machines ever becomes a mess, I can just install Ubuntu again. Everything that matters is on a git server anyway.

### One Private Network

I want to reach these machines from anywhere, not just when I am at home. The classic way to do that is port forwarding, where you tell your router to pass on traffic from the internet to a computer inside your network. The problem is that it does so for everyone. Within no time there are bots trying passwords on it, and from then on you depend on every piece of software behind that port being up to date and configured correctly. I am not confident enough in my own configuration for that.

I ended up with [Tailscale](https://tailscale.com/blog/how-tailscale-works), which creates a private network between your own devices. Every device makes its own key, and connections are encrypted directly between them. Both sides connect outwards, so nothing on the router has to be opened. The rest of the internet can't reach the machines at all.

On top of that I still use SSH with keys, like you would for any other server. That gives two layers. You first have to be on the network, and then you still need a key.

### One Machine That Stays On

Leaving all of them on all the time would be loud, hot and a waste of electricity. Luckily most computers support Wake-on-LAN. While the computer is off, its network card keeps listening, and if it receives a special message, the computer turns on. That message has to come from inside the same network, so you need one device there that is always awake.

I wanted that device to have passive cooling and to use little power. I also wanted to keep a few other things running on it, so my old Raspberry Pi 3 wasn't going to be enough. The best candidate was the Chromebook (cbook in the diagram below). It has no fan, uses very little power, and has a built-in battery that keeps it going if the power goes out. It also doesn't support Wake-on-LAN, so it was either going to be the one that is always on, or not be of much use at all.

It runs [UpSnap](https://github.com/seriousm4x/UpSnap), a lightweight web page with a list of all the machines, and buttons to turn them on and off.

```mermaid
flowchart TD
    L["My laptop, anywhere"] -->|Tailscale| C["cbook, always on"]
    C -->|turns on| P1["pc01"]
    C -->|turns on| P2["pc02"]
    C -->|turns on| L1["laptop01"]
    C -->|turns on| L2["laptop02"]
```

Once a machine is awake, I connect to it directly over Tailscale, without going through the Chromebook. When I am done, I turn it off again with UpSnap. That was the idea, and it is a good idea, as long as "off" works.

## The Hassle

### The Chromebook

Google did not design the Chromebook to run anything other than ChromeOS. To install Ubuntu you first have to replace the firmware, and the firmware is write-protected. On my model, the way to disable that protection is to open the laptop, unplug the battery, and start it on just the charger. After that you can replace the firmware with a script from mrchromebox.tech.

It also has no Wake-on-LAN, so if it turns off, nothing can turn it back on from a distance. That is fine for the one machine that is supposed to stay on. And after some issues with the Ubuntu installer, I managed to get everything installed.

This was the easy one.

### The PC That Turned Itself Back On

After I replaced Proxmox on the gaming PC, now called pc01, it stopped staying off. You heard a click, everything went quiet, and a few seconds later you heard a second click and it was back on. It didn't happen every time, so whenever I changed something and it shut down normally, I thought that I had fixed it.

What helped in the end was to stop guessing, and to make the problem quick to reproduce. Once I could reproduce the issue within two minutes, I could turn off half of the hardware, see if the problem was still there, and continue with the half that mattered. That led to a Bluetooth dongle that I wasn't even using.

Linux puts unused USB devices to sleep, and asks the USB port to give a signal when such a device gets unplugged. When the computer turns off, the motherboard cuts the power to the USB ports, so to the port it looks like somebody just unplugged the dongle. It gives the signal, and the motherboard wakes the computer up again. A connected keyboard happened to prevent this, so whenever I sat down at the PC to figure out what was wrong, the problem went away, making it seem like my changes had fixed the problem.

This took five days, and the fix was to unplug the dongle.

### The Laptop That Wouldn't Turn Off

One of the two laptops is an Acer Predator Helios 300 (G3-572), an old gaming laptop from 2017, which we will call helios for short. It had the opposite problem. Every now and then it would shut down almost completely. The screen went black and it disappeared from the network, but the fans kept spinning until someone held down the power button. For a computer that you want to control from a distance, this is about the worst thing that can happen. You can't wake it, because it isn't off. You can't connect to it, because it isn't on.

I updated the BIOS, which didn't help. Then I blamed the graphics driver, which looked right for a while, but wasn't it either. So we automated the testing. By "we" I mean me and a few AI agents, who did most of the digging, while I was in charge of holding down the power button every time it got stuck. The Chromebook would wake helios, shut it down, check whether it was really off, and start over. After more than 500 shutdowns, it turned out to hang in about one out of twenty. That explains a lot of the confusion, because at that rate ten good shutdowns in a row mean almost nothing.

I never found the actual cause. In every case Linux had done its job, and then the laptop didn't listen, which points to an issue in the firmware or the hardware itself. At some point I had to stop asking why it hangs, and start asking how to make it not matter.

### Pressing a Button That Isn't There

The blunt solution is a smart plug. If the laptop hangs, you cut the power. Laptops have a battery, so I opened it up and disconnected that. But a laptop that loses all power also stops listening for Wake-on-LAN, and helios has no working setting to start by itself when the power comes back. Now I could always turn it off, but no longer turn it on.

What decides whether the laptop starts is the embedded controller. This is a tiny separate computer on the motherboard, which handles things like the fans, the keyboard and the power button. When the power came back, it patiently waited for someone to press the button.

So we changed its program. The agents took it apart, and added a tiny piece of code that runs once when the power returns, and pretends that somebody is pressing the power button. If that had gone wrong, the laptop might never have started again, but a server that can't be turned on isn't of much use either. It took a few versions to get right, but now I switch on the plug, and half a minute later helios is on the network.

Turning it off means shutting it down, and then switching off the plug. It still hangs about once in every twenty times, but I no longer notice. The price is that without a battery the processor refuses to go above its base speed, which I have decided to live with.

## Was It Worth It?

If you only count the hours, probably not. For the time I spent on getting one old laptop to turn off, I could have rented quite a nice server.

Getting there was frustrating, but the machines now do what I wanted from the start. I can close my laptop while something keeps running, benchmarks get a computer to themselves, and agents get one they are allowed to break. And it's quite satisfying to do all of that on machines you yourself managed to set up.

I also had agents do a lot of the work, but they really struggle with this kind of system-level task, and it was interesting to see how. Three things kept going wrong, and each of them needed its own fix:

1. **They have no perception of time.** Once an agent noticed that the problem was more likely after the computer had been on for a while, it would try a fix, wait many hours, see if it had helped, and repeat. It is the same agent that happily runs a ten-minute test suite after every small code change. What helped was to not allow any fixes until they had found a way to reproduce the problem within a few minutes.
2. **They lose the overview.** After enough experiments there is too much context to keep track of, especially when the results seem to contradict each other. At that point DeepSeek V4.1 Flash even collapsed into an endless series of "uhms". So we wrote down every experiment in a markdown file, with the state of the system at the moment of shutdown as the input, and what we observed afterwards as the output. We also logged everything on the machines that could possibly be relevant, so that we could look up any detail that was missing from the file.
3. **They give up, or solve a different problem.** They were quick to call something impossible, or to suggest something that I couldn't use. So I wrote down what a solution had to do: the machine uses about 0 watts when it is off, and I can reliably turn it on and off from a distance. Every time an agent stepped outside of that, I made the description more precise. How it worked didn't matter, which is how we ended up with a smart plug and a firmware change to mimic a power button press.

I suspect more people will end up doing something like this. AI data centers are buying up so much memory that new hardware has become really expensive for everyone else, and [according to some analysts](https://www.pcgamer.com/hardware/memory/there-is-no-scenario-where-memory-prices-correct-in-the-second-half-of-2027-according-to-new-market-research) that won't change in 2027 either. Meanwhile there are a lot of perfectly fine computers in closets. They are slower than what you can buy today, but for most things they are fast enough, and you already own them.

Just check whether they turn on and off properly.
