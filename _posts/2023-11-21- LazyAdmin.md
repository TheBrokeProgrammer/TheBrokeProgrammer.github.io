---
title: LazyAdmin
categories: [THM Writeups]
tags: [thm,pentest]
image: /assets/img/uploads/bReNuXL.png
description: "TryHackMe LazyAdmin walkthrough: SweetRice CMS enumeration, MySQL credentials recovered from a backup file, and privilege escalation to root."
---

I performed an Nmap scan to thoroughly assess the network's security posture and identify any open ports. This detailed analysis helps in understanding potential vulnerabilities and securing the network effectively.

![img](/assets/img/uploads/bReNuXL.png)


I utilized ffuf to conduct a directory search for dirbusting, enabling the identification of hidden or unlisted directories within the target system.

```
ffuf -w /usr/share/wordlists/dirbuster/directory-list-2.3-medium.txt:FUZZ -u http://{TARGET-IP}/FUZZ
```

![img](/assets/img/uploads/bD4FIlF.png)

Upon discovering the /content directory, I accessed it and found a hint indicating that it is powered by the CMS SweetRice.

![img](/assets/img/uploads/LRou7df.png)

I conducted an additional ffuf scan targeting the `/content` directory to uncover any further hidden or unlisted subdirectories and files.

![img](/assets/img/uploads/fst4XDh.png)

The most significant discovery from the additional ffuf scan was the /inc directory, which contained potentially valuable information.

![img](/assets/img/uploads/ZJSrSFL.png)

There were numerous PHP files, which immediately made me think we might be able to upload a reverse shell. However, we cannot view the contents of these files.

But we see also that there is a mysql_backup directory and when i try to open that we will see a sql.



![img](/assets/img/uploads/wHyOsIE.png)



Aside from /inc directory there is also a /as directory which is a login page for SweetRice CMS

![img](/assets/img/uploads/buzGDUA.png)

Default credentials are not an option for this case, but we noticed that the database file is exposed, which might contain the credentials we need to gain access.

```
grep "passw" mysql_bakup_20191129023059-1.5.1.sql
```

![img](/assets/img/uploads/vkNsyfW.png)

You will find the credentials here, but the password is in hash form. We need to decrypt this hash using CrackStation.


![img](/assets/img/uploads/27dF6lw.png)


I used the credentials that we saw and yea we successfully login as manager.

![img](/assets/img/uploads/OedmQeQ.png)

The first thing that comes to mind in this situation is figuring out how we can upload our `revshell.php` file.

I discovered that the Ads feature allows file uploads, which provides an opportunity to upload our `revshell.php` file.

![img](/assets/img/uploads/ekGuk3j.png)

Let's set up our listener before navigating to the directory containing our `revshell.php` file.

![img](/assets/img/uploads/0CczBd6.png)

Load the revshell file and wait until we access to the shell.

![img](/assets/img/uploads/WLghU0t.png)

```
python3 -c 'import pty; pty.spawn("/bin/bash")'
```
Use this script to have a live shell

![img](/assets/img/uploads/eiOhobK.png)

We can see here the 1st flag for this challenge.



### PrivEsc

sudo -l command is used to list the permissions that a user has via sudo, which is a program that allows users to execute commands with the security privileges of another user, typically the superuser (root).

![img](/assets/img/uploads/Rb8nml9.png)

Let's see the value of the file.

![img](/assets/img/uploads/7u76vsu.png)

Using the `system()` function to execute a shell script is a common way to run external programs from within your code


Go to that file 

![img](/assets/img/uploads/IEo7Bkz.png)

A revshell script? Hmm maybe we can use this to be a root?

![img](/assets/img/uploads/nVm7Lvb.png)

Also the file indicate that the file is own by root but the other users can rwx the file.

Lets try to change the IP in the file with our IP and our port then setup another listener again

![img](/assets/img/uploads/T1oXQuu.png)

Run the perl file or the backup.pl file and lets see if we can connect.

![img](/assets/img/uploads/Wjn7URc.png)

yehey we are root now

![img](/assets/img/uploads/oUb1PDT.png)

We obtained the Final Flag!!!

