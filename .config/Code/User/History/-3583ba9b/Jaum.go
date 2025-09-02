package main

import (
	"fmt"
	"time"
)

func greet(name string) {
	fmt.Println("Hello", name)
}

func main() {
	go greet("World")
	time.Sleep(time.Second)
	fmt.Println("main done!")
}
